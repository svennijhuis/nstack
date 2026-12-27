import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.TreeSet;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Predicate;

public final class ModelCheck {

    public interface Spec<S> {
        List<S> initialStates();

        List<Step<S>> nextSteps(S state);

        Map<String, Predicate<S>> rules();

        default String chartLabel(S state) {
            return state.toString();
        }

        default String chartGroup(S state) {
            return null;
        }

        default String chartTitle() {
            return null;
        }

        /** What goes wrong when this rule breaks, in plain words for the chart ("a save is lost"); null for the default. */
        default String ruleInWords(String rule) {
            return null;
        }

        default Set<String> hiddenSteps() {
            return Set.of();
        }

        default Map<String, String> chartRegions(S state) {
            return null;
        }

        default List<String> chartParents(S state) {
            return List.of();
        }

        default boolean withinBounds(S state) {
            return true;
        }

        default boolean isFinished(S state) {
            return false;
        }

        default Map<String, Predicate<S>> mustReach() {
            return Map.of();
        }
    }

    public record Step<S>(String label, S to) {}

    private record Arrival<S>(S from, String step, int hash, int depth) {}

    /** The model broke the contract: a state changed after the checker stored it. */
    private static final class ModelError extends RuntimeException {
        ModelError(String message) {
            super(message);
        }
    }

    private record Options(Path chartFolder, int stateLimit, int pathsPerRule, boolean verbose) {}

    private static final int EXIT_ALL_RULES_HOLD = 0;
    private static final int EXIT_RULE_BROKEN = 1;
    private static final int EXIT_INCOMPLETE = 2;
    private static final int EXIT_MODEL_ERROR = 3;
    private static final int EXIT_CRASH = 4;
    private static final int TWICE_SAMPLE = 10_000;
    private static final int GROWTH_SAMPLE = 300_000;
    private static final Set<String> MUTABLE_TYPES = Set.of("java.util.ArrayList", "java.util.LinkedList", "java.util.Vector",
            "java.util.Stack", "java.util.ArrayDeque", "java.util.PriorityQueue", "java.util.HashMap", "java.util.LinkedHashMap",
            "java.util.TreeMap", "java.util.IdentityHashMap", "java.util.WeakHashMap", "java.util.EnumMap", "java.util.HashSet",
            "java.util.LinkedHashSet", "java.util.TreeSet", "java.util.RegularEnumSet", "java.util.JumboEnumSet",
            "java.util.Arrays$ArrayList", "java.util.BitSet");
    private static final String NO_STUCK_STATE = "NoStuckState";
    private static final String CAN_ALWAYS_FINISH = "CanAlwaysFinish";
    private static final int CHART_STATE_BUDGET = 40;
    private static final int CHART_ARROW_WARNING = 30;
    private static final int CHART_ARROW_LIMIT = 60;

    private static final int EXIT_USAGE = 64;

    public static void main(String[] arguments) throws Exception {
        Options options;
        try {
            options = parseOptions(arguments);
        } catch (RuntimeException error) {
            System.out.println("usage: ModelCheck [--out folder] [--max-states N] [--paths N] [--verbose]: " + error.getMessage());
            System.exit(EXIT_USAGE);
            return;
        }
        try {
            System.exit(runWithReruns(loadModel(), options));
        } catch (ModelError error) {
            System.out.println("MODEL ERROR: " + error.getMessage());
            System.exit(EXIT_MODEL_ERROR);
        } catch (OutOfMemoryError error) {
            System.out.println("CRASH: Java ran out of memory, so no rule result counts. Give java more memory"
                    + " (-Xmx8g on run.sh; the checker keeps every state in memory), or make the model smaller.");
            System.exit(EXIT_CRASH);
        } catch (StackOverflowError error) {
            System.out.println("CRASH: stack overflow, so no rule result counts. A state that holds itself, or an equals,"
                    + " hashCode, or toString that calls itself, recurses without end.");
            printModelFrames(error);
            System.exit(EXIT_CRASH);
        } catch (Throwable error) {
            Throwable cause = (error instanceof ReflectiveOperationException || error instanceof ExceptionInInitializerError)
                    && error.getCause() != null ? error.getCause() : error;
            System.out.println("CRASH: the model threw " + cause + ", so no rule result counts. This is not a broken rule:"
                    + " fix the model where the lines below point, and run again.");
            printModelFrames(cause);
            System.exit(EXIT_CRASH);
        }
    }

    /**
     * Whether the heap is still over 92% full right after garbage collection, on three checks in a row with a
     * collection between each. Java then spends minutes collecting before it gives up with OutOfMemoryError; stopping
     * here gives the same CRASH without the wait. It adds, for every heap pool, the smaller of what it held after its
     * last collection and what it holds now, and compares that with the whole heap: one pool alone can be full while the heap has room (Serial and Parallel move
     * what survives into a fixed old generation, and a Survivor pool can stay full). Three checks keep a collector
     * that counts objects made during its own cycle (ZGC) from stopping a run on one high reading. After those three,
     * it collects the whole heap once more and stops only if the heap is still nearly full.
     */
    private static final class HeapWatch {
        private static final List<java.lang.management.MemoryPoolMXBean> POOLS = new ArrayList<>();
        private static final List<java.lang.management.GarbageCollectorMXBean> COLLECTORS =
                java.lang.management.ManagementFactory.getGarbageCollectorMXBeans();
        private static int fullInARow;
        private static long collectionsAtLastFull = -1;

        static {
            for (java.lang.management.MemoryPoolMXBean pool : java.lang.management.ManagementFactory.getMemoryPoolMXBeans()) {
                // Generational ZGC's young pool reports, after a collection, what was made during its concurrent
                // cycle too, so it reads high while the heap has room; its old pool already spans the whole heap.
                boolean zgcYoung = pool.getName().contains("ZGC") && pool.getName().contains("Young");
                if (pool.getType() == java.lang.management.MemoryType.HEAP && pool.getCollectionUsage() != null && !zgcYoung) {
                    POOLS.add(pool);
                }
            }
        }

        static boolean nearlyFull() {
            long max = Runtime.getRuntime().maxMemory();
            if (POOLS.isEmpty() || max <= 0 || max == Long.MAX_VALUE) {
                return false;
            }
            long live = 0;
            for (java.lang.management.MemoryPoolMXBean pool : POOLS) {
                // A pool's reading after its last collection can be old (ZGC collects its old pool rarely), and what
                // it holds now includes garbage: what is still alive is at most the smaller of the two.
                java.lang.management.MemoryUsage after = pool.getCollectionUsage();
                java.lang.management.MemoryUsage now = pool.getUsage();
                if (after != null && now != null) {
                    live += Math.max(0, Math.min(after.getUsed(), now.getUsed()));
                }
            }
            if (live < max * 0.92) {
                fullInARow = 0;
                return false;
            }
            long collections = 0;
            for (java.lang.management.GarbageCollectorMXBean collector : COLLECTORS) {
                collections += Math.max(0, collector.getCollectionCount());
            }
            if (collections != collectionsAtLastFull) {
                fullInARow++;
                collectionsAtLastFull = collections;
            }
            if (fullInARow < 3) {
                return false;
            }
            // Before stopping, collect the whole heap once and read it again: near the least heap a model fits in, a
            // concurrent collector's readings can lag, and only a heap still nearly full after a full collection is really full.
            System.gc();
            Runtime runtime = Runtime.getRuntime();
            if (runtime.totalMemory() - runtime.freeMemory() < max * 0.92) {
                fullInARow = 0;
                return false;
            }
            return true;
        }
    }


    /** Prints the stack frames of an exception that are in the model, not in the checker or the JDK, or the first few. */
    private static void printModelFrames(Throwable error) {
        List<StackTraceElement> frames = java.util.Arrays.stream(error.getStackTrace())
                .filter(frame -> !frame.getClassName().startsWith("ModelCheck") && !frame.getClassName().matches("^(java|javax|jdk|sun|com\\.sun)\\..*"))
                .limit(8).toList();
        if (frames.isEmpty()) {
            frames = java.util.Arrays.stream(error.getStackTrace()).limit(8).toList();
        }
        frames.forEach(frame -> System.out.println("    at " + frame));
    }

    private static Options parseOptions(String[] arguments) {
        Path chartFolder = null;
        int stateLimit = 1_000_000;
        int pathsPerRule = 3;
        boolean verbose = false;
        for (int index = 0; index < arguments.length; index++) {
            switch (arguments[index]) {
                case "--out" -> chartFolder = Path.of(valueAfter(arguments, index++));
                case "--max-states" -> {
                    stateLimit = Integer.parseInt(valueAfter(arguments, index++));
                    if (stateLimit < 1) {
                        throw new IllegalArgumentException("--max-states must be 1 or more");
                    }
                }
                case "--paths" -> {
                    pathsPerRule = Integer.parseInt(valueAfter(arguments, index++));
                    if (pathsPerRule < 1) {
                        throw new IllegalArgumentException("--paths must be 1 or more");
                    }
                }
                case "--verbose" -> verbose = true;
                default -> throw new IllegalArgumentException("unknown option: " + arguments[index]);
            }
        }
        return new Options(chartFolder, stateLimit, pathsPerRule, verbose);
    }

    private static String valueAfter(String[] arguments, int index) {
        if (index + 1 >= arguments.length || arguments[index + 1].startsWith("--")) {
            throw new IllegalArgumentException(arguments[index] + " needs a value");
        }
        return arguments[index + 1];
    }

    @SuppressWarnings("unchecked")
    private static Spec<Object> loadModel() throws ReflectiveOperationException {
        return (Spec<Object>) Class.forName("Model").getDeclaredConstructor().newInstance();
    }

    private final Spec<Object> spec;
    private final Options options;
    private final Map<Object, Arrival<Object>> arrivals = new LinkedHashMap<>();
    private final Map<String, List<Object>> pathEnds = new LinkedHashMap<>();
    private final Map<String, Set<String>> pathEndKinds = new HashMap<>();
    /** Last steps already printed for a rule, so a later distinct cause is kept even past --paths. */
    private final Map<String, Set<String>> pathEndCauses = new HashMap<>();
    /** A path's boxes with repeats joined, as an id per state, so finding a path's kind walks each state once. */
    private final Map<Object, Integer> labelsTo = new HashMap<>();
    private final Map<List<Integer>, Integer> labelsChild = new HashMap<>();
    private final List<Integer> labelsLast = new ArrayList<>();
    private final Map<String, Integer> labelIds = new HashMap<>();
    private final Map<String, Integer> brokenStateCounts = new HashMap<>();
    private final Map<Object, Set<String>> rulesBrokenIn = new HashMap<>();
    private final List<Object> initialStates = new ArrayList<>();
    private final Map<Object, List<Object>> predecessors = new HashMap<>();
    private boolean anyStateFinished;
    private final Set<String> reached = new HashSet<>();
    private final Set<String> reachedEarlier;
    private final Map<Object, List<Object>> printedPaths = new HashMap<>();

    private final Set<String> pruneRules;
    private final Set<Object> prunedStates = new HashSet<>();
    private int outOfBounds;
    private int deepest;
    /** The first stored states, kept by value, so a new state equal to one of them can be compared with it. */
    private final Map<Object, Object> sampleStored = new HashMap<>();
    private int calledTwice;
    private final Map<Object, List<Object>> loops = new HashMap<>();
    private final Set<Object> loopStates = new HashSet<>();
    private static final List<String> REPORT = new ArrayList<>();

    private ModelCheck(Spec<Object> spec, Options options, Set<String> pruneRules, Set<String> reachedEarlier) {
        this.spec = spec;
        this.options = options;
        this.pruneRules = pruneRules;
        this.reachedEarlier = reachedEarlier;
    }

    private static int runWithReruns(Spec<Object> spec, Options options) throws IOException {
        ModelCheck pass = new ModelCheck(spec, options, Set.of(), Set.of());
        List<ModelCheck> earlier = new ArrayList<>();
        boolean complete = pass.check(Set.of());
        Set<String> broken = new LinkedHashSet<>(pass.pathEnds.keySet());
        Set<String> reachedEver = new HashSet<>(pass.reached);
        while (!complete && !broken.isEmpty() && !broken.equals(pass.pruneRules)) {
            Set<String> alreadyReported = new LinkedHashSet<>(broken);
            earlier.add(pass);
            pass.releaseForRerun();
            pass = new ModelCheck(spec, options, Set.copyOf(broken), Set.copyOf(reachedEver));
            pass.say("");
            pass.say("Rerun without exploring past the states that break " + String.join(", ", broken)
                    + ", so the other rules can finish. A HOLDS here holds up to those breaks.");
            complete = pass.check(alreadyReported);
            broken.addAll(pass.pathEnds.keySet());
            reachedEver.addAll(pass.reached);
        }
        if (options.chartFolder() != null) {
            Set<String> claimed = new HashSet<>();
            for (ModelCheck before : earlier) {
                pass.absorbPaths(before, claimed);
            }
            pass.writeChart(options.chartFolder());
            pass.writeReport(options.chartFolder());
        }
        if (!complete) {
            return EXIT_INCOMPLETE;
        }
        boolean allReached = reachedEver.containsAll(spec.mustReach().keySet());
        if (!broken.isEmpty() || !allReached) {
            return EXIT_RULE_BROKEN;
        }
        return pass.anyStateFinished ? EXIT_ALL_RULES_HOLD : EXIT_INCOMPLETE;
    }

    /**
     * Before a rerun: keeps only what absorbPaths reads, the states on this pass's paths, and lets the rest go, so a
     * rerun at the state limit does not need memory for two full passes.
     */
    private void releaseForRerun() {
        Set<Object> keep = new HashSet<>();
        pathEnds.values().forEach(ends -> ends.forEach(end -> {
            keep.addAll(printedPath(end));
            keep.addAll(loops.getOrDefault(end, List.of()));
        }));
        arrivals.keySet().retainAll(keep);
        rulesBrokenIn.keySet().retainAll(keep);
        loopStates.retainAll(keep);
        predecessors.clear();
        prunedStates.clear();
        labelsTo.clear();
        labelsChild.clear();
        labelsLast.clear();
        sampleStored.clear();
    }

    /** Copies the paths an earlier pass printed into this one, so the chart of a rerun still shows and marks them, numbered as printed. */
    private void absorbPaths(ModelCheck before, Set<String> claimed) {
        before.pathEnds.forEach((rule, ends) -> {
            if (!claimed.add(rule)) {
                return;
            }
            pathEnds.put(rule, new ArrayList<>(ends));
            for (Object end : ends) {
                Object previous = null;
                List<Object> path = before.printedPath(end);
                printedPaths.put(end, path);
                for (Object state : path) {
                    arrivals.putIfAbsent(state, before.arrivals.get(state));
                    rulesBrokenIn.computeIfAbsent(state, ignored -> new LinkedHashSet<>())
                            .addAll(before.rulesBrokenIn.getOrDefault(state, Set.of()));
                    if (previous != null && !predecessors.getOrDefault(state, List.of()).contains(previous)) {
                        predecessors.computeIfAbsent(state, ignored -> new ArrayList<>()).add(previous);
                    }
                    previous = state;
                }
                List<Object> loop = before.loops.get(end);
                if (loop != null) {
                    loops.put(end, loop);
                    loopStates.addAll(loop);
                }
            }
        });
    }

    private boolean check(Set<String> alreadyReported) {
        long startedAt = System.nanoTime();
        boolean complete = explore();
        checkStoredStatesUnchanged();
        if (complete) {
            checkEveryStateCanFinish();
            checkStoredStatesUnchanged();
        }
        long milliseconds = (System.nanoTime() - startedAt) / 1_000_000;
        printReport(complete, milliseconds, alreadyReported);
        return complete;
    }

    private boolean explore() {
        ArrayDeque<Object> queue = new ArrayDeque<>();
        List<Object> starts = spec.initialStates();
        if (starts == null || starts.isEmpty()) {
            throw new ModelError("initialStates() returned no state, so nothing can be checked. Return the starting states.");
        }
        Set<String> reserved = new HashSet<>(spec.rules().keySet());
        reserved.retainAll(Set.of(NO_STUCK_STATE, CAN_ALWAYS_FINISH));
        if (!reserved.isEmpty()) {
            throw new ModelError("rules() names a rule " + reserved + ", which the checker adds itself. Rename it.");
        }
        for (Object state : starts) {
            if (arrivals.putIfAbsent(state, new Arrival<>(null, null, state.hashCode(), 0)) == null) {
                initialStates.add(state);
                queue.add(state);
                sampleStored.put(state, state);
                warnAboutMutableParts(state);
            }
        }
        while (!queue.isEmpty()) {
            Object state = queue.poll();
            int stored = storedHash(state);
            List<Step<Object>> steps = stepsFrom(state, stored);
            boolean explore = inspect(state, steps);
            if (state.hashCode() != stored) {
                throw new ModelError("nextSteps, rules(), mustReach(), isFinished(), or withinBounds() changed the state it was given,"
                        + " in or after one of the steps " + steps.stream().map(Step::label).toList()
                        + ". Build each next state from copies (List.copyOf, a new record), and let every check only read the state."
                        + " The state now: " + state);
            }
            if (!explore) {
                continue;
            }
            for (Step<Object> step : steps) {
                predecessors.computeIfAbsent(step.to(), ignored -> new ArrayList<>()).add(state);
                if (arrivals.containsKey(step.to())) {
                    Object earlier = sampleStored.get(step.to());
                    if (earlier != null && earlier != step.to() && !String.valueOf(earlier).equals(String.valueOf(step.to()))) {
                        throw new ModelError(equalButDifferent(step.to()) + " The stored state: " + earlier);
                    }
                    continue;
                }
                if (arrivals.size() >= options.stateLimit()) {
                    inspectQueued(queue);
                    return false;
                }
                int depth = arrivals.get(state).depth() + 1;
                deepest = Math.max(deepest, depth);
                arrivals.put(step.to(), new Arrival<>(state, step.label(), step.to().hashCode(), depth));
                if (sampleStored.size() < TWICE_SAMPLE) {
                    sampleStored.put(step.to(), step.to());
                }
                warnAboutMutableParts(step.to());
                if ((arrivals.size() & 4095) == 0 && HeapWatch.nearlyFull()) {
                    throw new OutOfMemoryError("the heap stayed nearly full after garbage collection");
                }
                queue.add(step.to());
            }
        }
        return true;
    }

    /**
     * Calls nextSteps, and stops with a model error when a state changed after it was stored or while nextSteps ran:
     * a step that changes a list, array, map, or builder in place changes every state that holds it, and the
     * checker's map of seen states can no longer find them.
     */
    private int storedHash(Object state) {
        Arrival<Object> arrival = arrivals.get(state);
        if (arrival == null) {
            throw new ModelError("a state changed after the checker stored it, so some step changed a list, array, map,"
                    + " or builder that this state shares. Build each next state from copies (List.copyOf, a new record)."
                    + " The state now: " + state);
        }
        return arrival.hash();
    }

    private List<Step<Object>> stepsFrom(Object state, int stored) {
        List<Step<Object>> steps = spec.nextSteps(state);
        if (steps == null || steps.stream().anyMatch(step -> step == null || step.to() == null || step.label() == null)) {
            throw new ModelError("nextSteps returned null, a null step, or a step with a null label or state, from the state " + state
                    + ". Return an empty list when there is no step.");
        }
        if (calledTwice < TWICE_SAMPLE && state.hashCode() == stored) {
            calledTwice++;
            checkSameStepsTwice(state, steps);
        }
        return steps;
    }

    /**
     * Calls nextSteps a second time on the first states it explores. A model whose nextSteps reads or changes anything
     * besides its argument (a builder, a list, or a counter kept in a field) gives other steps the second time, or changes
     * the states the first call returned.
     */
    private void checkSameStepsTwice(Object state, List<Step<Object>> steps) {
        List<Integer> hashes = steps.stream().map(step -> step.to().hashCode()).toList();
        List<Step<Object>> again = spec.nextSteps(state);
        for (int index = 0; index < steps.size(); index++) {
            if (steps.get(index).to().hashCode() != hashes.get(index)) {
                throw new ModelError("calling nextSteps again changed the state its first call returned for the step \""
                        + steps.get(index).label() + "\", so the two calls share a list, map, or builder."
                        + " Build each next state from copies (List.copyOf, a new record). That state now: " + steps.get(index).to());
            }
        }
        for (Step<Object> step : steps) {
            warnAboutMutableParts(step.to());
        }
        for (Step<Object> step : again) {
            warnAboutMutableParts(step.to());
        }
        if (!sameSteps(steps, again)) {
            if (sorted(steps).equals(sorted(again))) {
                throw new ModelError("nextSteps gave steps that print the same but are not equal when called twice on the same"
                        + " state, so a state holds a class without equals and hashCode (a plain class, or a lambda that captures"
                        + " a value), or a NaN in such a class. Use a record, or give the class equals and hashCode."
                        + " The steps: " + sorted(steps));
            }
            int index = 0;
            while (index < Math.min(steps.size(), again.size()) && steps.get(index).equals(again.get(index))) {
                index++;
            }
            String first = index < steps.size() ? steps.get(index).label() + " -> " + steps.get(index).to() : "no step";
            String second = index < again.size() ? again.get(index).label() + " -> " + again.get(index).to() : "no step";
            throw new ModelError("nextSteps gave other steps when called twice on the same state, so it reads or changes"
                    + " something besides its argument (a builder, a list, or a counter kept in a field). Step " + (index + 1)
                    + " the first time: " + first + "; the second time: " + second + ". The state: " + state);
        }
    }

    /**
     * At the state limit: the numbers, and the sizes of lists, sets, maps, and arrays, in the state whose largest value is
     * still rising at the deepest steps. A field that grows without end keeps doing so; a bounded one levels off.
     */
    private List<String> growingFields() {
        Map<String, int[]> largestAtDepth = new java.util.TreeMap<>();
        int stride = Math.max(1, arrivals.size() / GROWTH_SAMPLE);
        int index = 0;
        for (Map.Entry<Object, Arrival<Object>> entry : arrivals.entrySet()) {
            // A state past withinBounds is not explored, so a value there is bounded already: leave it out.
            if (index++ % stride != 0 || !spec.withinBounds(entry.getKey())) {
                continue;
            }
            int depth = entry.getValue().depth();
            Map<String, Integer> measures = new HashMap<>();
            measure(entry.getKey(), entry.getKey().getClass().isRecord() ? entry.getKey().getClass().getSimpleName() : "state", 0, measures);
            measures.forEach((where, value) -> {
                int[] largest = largestAtDepth.computeIfAbsent(where, ignored -> {
                    int[] fresh = new int[deepest + 1];
                    java.util.Arrays.fill(fresh, Integer.MIN_VALUE);
                    return fresh;
                });
                largest[depth] = Math.max(largest[depth], value);
            });
        }
        List<String> lines = new ArrayList<>();
        if (deepest < 3) {
            return lines;
        }
        int third = deepest / 3;
        int twoThirds = 2 * deepest / 3;
        largestAtDepth.forEach((where, largest) -> {
            int upToThird = upTo(largest, third);
            int upToTwoThirds = upTo(largest, twoThirds);
            int upToEnd = upTo(largest, deepest);
            if (upToEnd > upToTwoThirds && upToTwoThirds > upToThird) {
                lines.add(where.endsWith(MIN_SUFFIX)
                        ? where.substring(0, where.length() - MIN_SUFFIX.length()) + " (falling, smallest): " + -upToThird + ", " + -upToTwoThirds + ", " + -upToEnd
                        : where + ": " + upToThird + ", " + upToTwoThirds + ", " + upToEnd);
            }
        });
        return lines;
    }

    private static String equalButDifferent(Object state) {
        return "a new state is equal to a stored one but prints differently, so an equals or hashCode in the state leaves out"
                + " a field, and states that differ count as one. Use records, or compare every field. The new state: " + state;
    }

    /** One state at the deepest depth, printed, cut to 400 characters. */
    private String deepestState() {
        for (Map.Entry<Object, Arrival<Object>> entry : arrivals.entrySet()) {
            if (entry.getValue().depth() == deepest) {
                String shown = String.valueOf(entry.getKey());
                return shown.length() > 400 ? shown.substring(0, 400) + "..." : shown;
            }
        }
        return "none";
    }

    private static boolean sameSteps(List<Step<Object>> first, List<Step<Object>> second) {
        if (first.equals(second)) {
            return true;
        }
        Map<Step<Object>, Integer> counts = new HashMap<>();
        first.forEach(step -> counts.merge(step, 1, Integer::sum));
        second.forEach(step -> counts.merge(step, -1, Integer::sum));
        return first.size() == second.size() && counts.values().stream().allMatch(count -> count == 0);
    }

    private static List<String> sorted(List<Step<Object>> steps) {
        return steps.stream().map(step -> step.label() + " -> " + step.to()).sorted().toList();
    }

    private static int upTo(int[] largest, int depth) {
        int result = Integer.MIN_VALUE;
        for (int index = 0; index <= depth; index++) {
            result = Math.max(result, largest[index]);
        }
        return result;
    }

    private static final int NESTING_LIMIT = 8;
    /** How deep the search for arrays goes before it stops the run rather than leave a part unsearched. */
    private static final int SEARCH_LIMIT = 64;

    /** The parts of a state the checker reads: a record's components, or the fields of a plain class of the model. */
    private static List<Map.Entry<String, Object>> partsOf(Object value) {
        Reader[] readers = READERS.get(value.getClass());
        List<Map.Entry<String, Object>> parts = new ArrayList<>(readers.length);
        for (Reader reader : readers) {
            try {
                parts.add(new java.util.AbstractMap.SimpleEntry<>(reader.name(), reader.read(value)));
            } catch (Error error) {
                throw error;
            } catch (Throwable ignored) {
                // A part the checker cannot read is left out.
            }
        }
        return parts;
    }

    /** Reads one part of a state: a record component or a field, through a method handle made once per class. */
    private record Reader(String name, java.lang.invoke.MethodHandle getter) {
        Object read(Object value) throws Throwable {
            return getter.invoke(value);
        }
    }

    /**
     * The readers of each class, made once: reflection that looks up and opens an accessor on every call made the
     * search for arrays and the growth report many times slower than the checker itself.
     */
    private static final ClassValue<Reader[]> READERS = new ClassValue<>() {
        @Override
        protected Reader[] computeValue(Class<?> type) {
            List<Reader> readers = new ArrayList<>();
            java.lang.invoke.MethodHandles.Lookup lookup = java.lang.invoke.MethodHandles.lookup();
            if (type.isRecord()) {
                for (java.lang.reflect.RecordComponent part : type.getRecordComponents()) {
                    try {
                        java.lang.reflect.Method accessor = part.getAccessor();
                        accessor.setAccessible(true);
                        readers.add(new Reader(part.getName(), lookup.unreflect(accessor).asType(
                                java.lang.invoke.MethodType.methodType(Object.class, Object.class))));
                    } catch (ReflectiveOperationException | RuntimeException ignored) {
                        // A part the checker cannot read is left out.
                    }
                }
            } else if (isPlainModelClass(type)) {
                for (Class<?> level = type; level != null && level != Object.class; level = level.getSuperclass()) {
                    for (java.lang.reflect.Field field : level.getDeclaredFields()) {
                        if (java.lang.reflect.Modifier.isStatic(field.getModifiers()) || field.isSynthetic()) {
                            continue;
                        }
                        try {
                            field.setAccessible(true);
                            readers.add(new Reader(field.getName(), lookup.unreflectGetter(field).asType(
                                    java.lang.invoke.MethodType.methodType(Object.class, Object.class))));
                        } catch (ReflectiveOperationException | RuntimeException ignored) {
                            // A field the checker cannot read is left out.
                        }
                    }
                }
            }
            return readers.toArray(new Reader[0]);
        }
    };

    /** A class the model wrote that is not a record or an enum: the checker cannot trust its equals and hashCode. */
    private static boolean isPlainModelClass(Class<?> type) {
        String name = type.getName();
        return !type.isRecord() && !type.isEnum() && !type.isArray() && !type.isPrimitive() && !type.isSynthetic()
                && !(type.getEnclosingClass() != null && type.getEnclosingClass().isEnum())
                && !name.startsWith("java.") && !name.startsWith("javax.") && !name.startsWith("jdk.") && !name.startsWith("sun.")
                && !name.startsWith("com.sun.") && !name.startsWith("ModelCheck");
    }

    /** One number per place in the state: its largest value, and, under the same name with MIN_SUFFIX, minus its smallest. */
    private static final String MIN_SUFFIX = "\u0000min";

    private static void number(String where, long value, Map<String, Integer> measures) {
        int clamped = (int) Math.max(Integer.MIN_VALUE + 1, Math.min(Integer.MAX_VALUE, value));
        measures.merge(where, clamped, Math::max);
        measures.merge(where + MIN_SUFFIX, -clamped, Math::max);
    }

    private static void measure(Object value, String where, int nesting, Map<String, Integer> measures) {
        if (value == null) {
            return;
        }
        if (nesting > NESTING_LIMIT) {
            // Deeper parts get no names of their own, but a chain that keeps getting deeper still shows as growing.
            measures.merge(where + " depth", depthOf(value, 0), Math::max);
            return;
        }
        if (value instanceof Integer || value instanceof Long || value instanceof Short || value instanceof Byte) {
            number(where, ((Number) value).longValue(), measures);
            return;
        }
        if (value instanceof Double || value instanceof Float) {
            double real = ((Number) value).doubleValue();
            if (Double.isFinite(real)) {
                number(where, (long) Math.floor(real), measures);
            }
            return;
        }
        if (value instanceof java.math.BigInteger big) {
            number(where, big.bitLength() < 63 ? big.longValue() : big.signum() * Long.MAX_VALUE, measures);
            return;
        }
        if (value instanceof java.math.BigDecimal big) {
            java.math.BigInteger whole = big.setScale(0, java.math.RoundingMode.FLOOR).toBigInteger();
            number(where, whole.bitLength() < 63 ? whole.longValue() : whole.signum() * Long.MAX_VALUE, measures);
            return;
        }
        if (value instanceof CharSequence text) {
            measures.merge(where + " length", text.length(), Math::max);
            return;
        }
        if (value instanceof java.util.Optional<?> optional) {
            optional.ifPresent(inside -> measure(inside, where, nesting + 1, measures));
            return;
        }
        if (value.getClass().isArray()) {
            measures.merge(where + " size", java.lang.reflect.Array.getLength(value), Math::max);
            return;
        }
        if (value instanceof Map<?, ?> map) {
            measures.merge(where + " size", map.size(), Math::max);
            map.forEach((key, inside) -> {
                measure(key, where + " key", nesting + 1, measures);
                measure(inside, where + " value", nesting + 1, measures);
            });
            return;
        }
        if (value instanceof java.util.Collection<?> items) {
            measures.merge(where + " size", items.size(), Math::max);
            for (Object item : items) {
                measure(item, where + "[]", nesting + 1, measures);
            }
            return;
        }
        for (Map.Entry<String, Object> part : partsOf(value)) {
            measure(part.getValue(), where + "." + part.getKey(), nesting + 1, measures);
        }
    }

    /** How many levels of records, lists, maps, and Optional a value holds, up to SEARCH_LIMIT. */
    private static int depthOf(Object value, int nesting) {
        if (value == null || nesting >= SEARCH_LIMIT) {
            return 0;
        }
        java.util.Collection<?> inside;
        if (value instanceof java.util.Optional<?> optional) {
            inside = optional.isPresent() ? List.of(optional.get()) : List.of();
        } else if (value instanceof Map<?, ?> map) {
            inside = new ArrayList<Object>(map.values());
        } else if (value instanceof java.util.Collection<?> items) {
            inside = items;
        } else {
            inside = partsOf(value).stream().map(Map.Entry::getValue).toList();
        }
        int deepest = 0;
        for (Object item : inside) {
            deepest = Math.max(deepest, depthOf(item, nesting + 1));
        }
        return 1 + deepest;
    }

    /** At the end of a pass: every stored state must still hash as it did when stored, also one no step reached again. */
    private void checkStoredStatesUnchanged() {
        for (Map.Entry<Object, Arrival<Object>> entry : arrivals.entrySet()) {
            if (entry.getKey().hashCode() != entry.getValue().hash()) {
                throw new ModelError("a state changed after the checker stored it, so some step changed a list, array, map,"
                        + " or builder that this state shares, possibly with a state built in the same nextSteps call."
                        + " Build each next state from copies (List.copyOf, a new record). The state now: " + entry.getKey());
            }
        }
    }

    private static final Set<String> mutableWarnings = new TreeSet<>();

    /**
     * Throws MODEL ERROR when a state holds an array. Warns once per place where a state holds a list, set, or map that can be changed in place. The checker cannot
     * see every such change (two states built from one builder in the same nextSteps call look the same), so it warns.
     */
    private void warnAboutMutableParts(Object state) {
        findMutableParts(state, state.getClass().getSimpleName(), 0);
    }

    private void findMutableParts(Object value, String where, int nesting) {
        if (value == null) {
            return;
        }
        if (nesting > SEARCH_LIMIT && !cannotHoldContainers(value.getClass())) {
            String shown = where.length() > 160 ? where.substring(0, 80) + "..." + where.substring(where.length() - 60) : where;
            throw new ModelError(shown + " is nested more than " + SEARCH_LIMIT + " levels deep, so the checker cannot search it"
                    + " for arrays and lists changed in place. Flatten the state: keep a List of records, not a record that holds"
                    + " the one before it.");
        }
        Class<?> type = value.getClass();
        if (value instanceof java.util.Optional<?> optional) {
            optional.ifPresent(inside -> findMutableParts(inside, where, nesting + 1));
            return;
        }
        if (type.isArray()) {
            throw new ModelError(where + " is an array (" + type.getComponentType().getSimpleName() + "[]). A record compares"
                    + " arrays by identity, so equal states never match, and an array changed in place goes unseen."
                    + " Use a List (List.copyOf) instead; do not clone the array.");
        }
        if (value instanceof java.util.BitSet) {
            warnMutable(where, "BitSet");
            return;
        }
        if (value instanceof java.util.Collection<?> || value instanceof Map<?, ?>) {
            String name = type.getName();
            int dollar = name.indexOf('$');
            if (MUTABLE_TYPES.contains(name) || name.startsWith("java.util.concurrent.")) {
                warnMutable(where, name.substring(name.lastIndexOf('.') + 1));
            } else if (name.startsWith("java.util.Collections$Unmodifiable") || name.startsWith("java.util.Collections$Synchronized")
                    || name.startsWith("java.util.Collections$Checked")
                    || (dollar > 0 && MUTABLE_TYPES.contains(name.substring(0, dollar)))) {
                if (mutableWarnings.add(where)) {
                    say("WARNING " + where + " is a view (" + name.substring(name.lastIndexOf('.') + 1) + ") over another collection,"
                            + " which can still change in place, and the view with it. Use List.copyOf, Set.copyOf, or Map.copyOf, which copy.");
                }
            }
            if (value instanceof Map<?, ?> map) {
                scanAll(map.keySet(), where, nesting);
                scanAll(map.values(), where, nesting);
            } else {
                scanAll((java.util.Collection<?>) value, where, nesting);
            }
            return;
        }
        if (type.isRecord() && !MAY_HOLD_CONTAINERS.get(type)) {
            return;
        }
        if (isPlainModelClass(type) && mutableWarnings.add(where)) {
            say("WARNING " + where + " is a plain class (" + type.getSimpleName() + "), not a record. The checker cannot trust its"
                    + " equals and hashCode: one that leaves out a field merges states that differ, and one that can change in place"
                    + " goes unseen. Make it a record.");
        }
        for (Map.Entry<String, Object> part : partsOf(value)) {
            findMutableParts(part.getValue(), where + "." + part.getKey(), nesting + 1);
        }
    }

    /** Every item of a collection, or of a map's keys or values, searched for arrays and mutable parts. */
    private void scanAll(java.util.Collection<?> items, String where, int nesting) {
        for (Object item : items) {
            if (item != null && !cannotHoldContainers(item.getClass())) {
                findMutableParts(item, where + "[]", nesting + 1);
            }
        }
    }

    private static boolean cannotHoldContainers(Class<?> type) {
        return type == String.class || type == Integer.class || type == Long.class || type == Boolean.class || type.isEnum()
                || (type.isRecord() && !MAY_HOLD_CONTAINERS.get(type));
    }

    /**
     * Whether a record's parts can hold an array or a collection. A record of only primitives, boxed values, strings,
     * enums, and such records cannot, so the search for arrays skips it: searching every state stays cheap.
     */
    private static final ClassValue<Boolean> MAY_HOLD_CONTAINERS = new ClassValue<>() {
        @Override
        protected Boolean computeValue(Class<?> type) {
            return mayHold(type, 0);
        }
    };

    private static boolean mayHold(Class<?> type, int nesting) {
        if (type.isPrimitive() || type.isEnum() || type == String.class || type == Boolean.class || type == Character.class
                || Number.class.isAssignableFrom(type) && java.lang.reflect.Modifier.isFinal(type.getModifiers())) {
            return false;
        }
        if (!type.isRecord() || nesting > NESTING_LIMIT) {
            return true;
        }
        for (java.lang.reflect.RecordComponent part : type.getRecordComponents()) {
            if (mayHold(part.getType(), nesting + 1)) {
                return true;
            }
        }
        return false;
    }

    private void warnMutable(String where, String kind) {
        if (mutableWarnings.add(where)) {
            say("WARNING " + where + " is a mutable " + kind + ", which can be changed in place. A step that changes it, or reuses it"
                    + " for two next states, can make a rule HOLD that breaks. Use List.copyOf, Set.copyOf, Map.copyOf, or a record.");
        }
    }

    private boolean inspect(Object state, List<Step<Object>> steps) {
        recordBrokenRules(state);
        spec.mustReach().forEach((goal, matches) -> {
            if (matches.test(state)) {
                reached.add(goal);
            }
        });
        if (!pruneRules.isEmpty() && rulesBrokenIn.getOrDefault(state, Set.of()).stream().anyMatch(pruneRules::contains)) {
            prunedStates.add(state);
            return false;
        }
        if (!spec.withinBounds(state)) {
            prunedStates.add(state);
            outOfBounds++;
            return false;
        }
        if (steps.isEmpty() && !spec.isFinished(state)) {
            recordBreak(NO_STUCK_STATE, state);
        }
        return true;
    }

    private void inspectQueued(ArrayDeque<Object> queue) {
        while (!queue.isEmpty()) {
            Object state = queue.poll();
            inspect(state, stepsFrom(state, storedHash(state)));
        }
    }

    private void checkEveryStateCanFinish() {
        ArrayDeque<Object> queue = new ArrayDeque<>();
        Set<Object> canFinish = new HashSet<>();
        for (Object state : arrivals.keySet()) {
            if (spec.isFinished(state)) {
                canFinish.add(state);
                queue.add(state);
            }
        }
        anyStateFinished = !canFinish.isEmpty();
        for (Object state : prunedStates) {
            if (canFinish.add(state)) {
                queue.add(state);
            }
        }
        while (!queue.isEmpty()) {
            for (Object previous : predecessors.getOrDefault(queue.poll(), List.of())) {
                if (canFinish.add(previous)) {
                    queue.add(previous);
                }
            }
        }
        if (!anyStateFinished) {
            return;
        }
        for (Object state : arrivals.keySet()) {
            boolean stuck = rulesBrokenIn.getOrDefault(state, Set.of()).contains(NO_STUCK_STATE);
            if (!canFinish.contains(state) && !stuck) {
                recordBreak(CAN_ALWAYS_FINISH, state);
            }
        }
        for (Object end : pathEnds.getOrDefault(CAN_ALWAYS_FINISH, List.of())) {
            List<Object> loop = findLoop(end, canFinish);
            if (!loop.isEmpty()) {
                loops.put(end, loop);
                loopStates.addAll(loop);
            }
        }
    }

    private List<Object> findLoop(Object start, Set<Object> canFinish) {
        Map<Object, Integer> indexOnPath = new HashMap<>();
        List<Object> path = new ArrayList<>();
        Object state = start;
        Set<Object> seen = new HashSet<>();
        while (state != null && !indexOnPath.containsKey(state)) {
            indexOnPath.put(state, path.size());
            path.add(state);
            seen.add(state);
            Object next = null;
            for (Step<Object> step : spec.nextSteps(state)) {
                if (!canFinish.contains(step.to()) && arrivals.containsKey(step.to())
                        && (indexOnPath.containsKey(step.to()) || !seen.contains(step.to()))) {
                    next = step.to();
                    if (indexOnPath.containsKey(next)) {
                        break;
                    }
                }
            }
            state = next;
        }
        if (state == null) {
            return List.of();
        }
        return new ArrayList<>(path.subList(indexOnPath.get(state), path.size()));
    }

    private void recordBrokenRules(Object state) {
        spec.rules().forEach((rule, holds) -> {
            if (!holds.test(state)) {
                recordBreak(rule, state);
            }
        });
    }

    /**
     * Records a place a rule starts breaking. Keeps the shortest path of each new path kind, up to --paths,
     * and also the shortest path of each other last step, so a shorter cause does not crowd out a deeper one.
     */
    private void recordBreak(String rule, Object state) {
        rulesBrokenIn.computeIfAbsent(state, ignored -> new LinkedHashSet<>()).add(rule);
        brokenStateCounts.merge(rule, 1, Integer::sum);
        List<Object> ends = pathEnds.computeIfAbsent(rule, ignored -> new ArrayList<>());
        Object previous = arrivals.get(state).from();
        if (previous != null && rulesBrokenIn.getOrDefault(previous, Set.of()).contains(rule)) {
            return;
        }
        String cause = String.valueOf(arrivals.get(state).step());
        boolean newCause = !pathEndCauses.getOrDefault(rule, Set.of()).contains(cause);
        if (ends.size() >= options.pathsPerRule() && !newCause) {
            return;
        }
        String kind = pathKind(state);
        if (!pathEndKinds.computeIfAbsent(rule, ignored -> new HashSet<>()).add(kind)) {
            return;
        }
        pathEndCauses.computeIfAbsent(rule, ignored -> new HashSet<>()).add(cause);
        ends.add(state);
    }

    /**
     * The boxes a path passes, with repeats joined, and its last step. Each state's boxes are kept as an id, so a rule
     * that starts breaking at thousands of depths (a crash allowed at every count of an endless counter) walks each
     * state once, not once per place it breaks.
     */
    private String pathKind(Object last) {
        return labelsOf(last) + " | " + arrivals.get(last).step();
    }

    private int labelsOf(Object last) {
        List<Object> unknown = new ArrayList<>();
        Integer known = null;
        for (Object state = last; state != null; state = arrivals.get(state).from()) {
            known = labelsTo.get(state);
            if (known != null) {
                break;
            }
            unknown.add(state);
        }
        int id = known == null ? -1 : known;
        for (int i = unknown.size() - 1; i >= 0; i--) {
            Object state = unknown.get(i);
            int label = labelIds.computeIfAbsent(spec.chartLabel(state), ignored -> labelIds.size());
            if (id < 0 || labelsLast.get(id) != label) {
                int parent = id;
                id = labelsChild.computeIfAbsent(List.of(parent, label), ignored -> {
                    labelsLast.add(label);
                    return labelsLast.size() - 1;
                });
            }
            labelsTo.put(state, id);
        }
        return id;
    }

    private List<String> allRules() {
        List<String> rules = new ArrayList<>(new java.util.TreeSet<>(spec.rules().keySet()));
        rules.add(NO_STUCK_STATE);
        rules.add(CAN_ALWAYS_FINISH);
        return rules;
    }

    private static final List<String> CHART_NOTES = new ArrayList<>();

    private static void chartNote(String line) {
        System.out.println("Chart: " + line);
        CHART_NOTES.add(line);
    }

    private static String escape(String text) {
        StringBuilder escaped = new StringBuilder();
        for (char character : text.toCharArray()) {
            if ("#\";%<>{}".indexOf(character) >= 0) {
                escaped.append('#').append((int) character).append(';');
            } else {
                escaped.append(character);
            }
        }
        return escaped.toString();
    }

    private static String quotedTitle(String title) {
        return "\"" + title.replace("\\", "\\\\").replace("\"", "\\\"") + "\"";
    }

    private void say(String line) {
        System.out.println(line);
        REPORT.add(line);
    }

    private void printReport(boolean complete, long milliseconds, Set<String> alreadyReported) {
        System.out.println("(" + milliseconds + " ms)");
        say(arrivals.size() + " states explored.");
        if (outOfBounds > 0) {
            say(outOfBounds + " states are past withinBounds: rules are checked in them, but they are not explored and not checked for being stuck.");
        }
        if (!complete) {
            say("Stopped at the state limit: rules that hold so far are not proven. Make the model smaller.");
            say("The deepest state found is " + deepest + (deepest == 1 ? " step" : " steps") + " from the start.");
            List<String> growing = growingFields();
            if (growing.isEmpty()) {
                say("No number or list size in the state still grows at that depth: the model likely has too many combinations.");
                say("The checker reads numbers, text lengths, and the sizes of lists, sets, maps, and arrays, in records and in"
                        + " the model's own classes. Compare a deepest state with the start for anything else that grows: "
                        + deepestState());
            } else {
                say("Still growing at the deepest steps (the largest value at about a third, two thirds, and all of that depth):");
                growing.forEach(line -> say("  " + line));
                say("Still growing does not prove it has no end: a value with a limit the run has not reached yet rises too."
                        + " Check each one in the code: if nothing limits it, it grows without end and the run can never finish:"
                        + " cap it, keep it modulo, or bound it with withinBounds; a version a write compares is never capped or kept modulo,"
                        + " only bounded with withinBounds or replaced by a per-reader readCurrent. If the code limits it, the model has too many"
                        + " combinations before that limit: lower a size. If its value rises again with a bigger --max-states"
                        + " and the code has no limit, it has no end.");
            }
        }
        for (String goal : new java.util.TreeSet<>(spec.mustReach().keySet())) {
            boolean reachedGoal = reached.contains(goal) || reachedEarlier.contains(goal);
            say((reachedGoal ? "REACHED " : complete && pruneRules.isEmpty() ? "NEVER   " : "UNKNOWN ") + goal);
        }
        for (String rule : allRules()) {
            if (alreadyReported.contains(rule)) {
                continue;
            }
            List<Object> ends = pathEnds.get(rule);
            if (ends == null && rule.equals(CAN_ALWAYS_FINISH) && complete && !anyStateFinished) {
                say(pruneRules.isEmpty()
                        ? "UNKNOWN " + rule + ": isFinished is never true, so no state can finish. Define isFinished."
                        : "UNKNOWN " + rule + ": this rerun reached no finished state before the states that break "
                                + String.join(", ", new TreeSet<>(pruneRules)) + ", so it is unchecked past them.");
                continue;
            }
            if (ends == null) {
                say((complete ? "HOLDS   " : "UNKNOWN ") + rule);
                continue;
            }
            say("BROKEN  " + rule + " in " + brokenStateCounts.get(rule) + (brokenStateCounts.get(rule) == 1 ? " state." : " states.") + " Shortest path to each place it starts breaking, and to each other step that starts breaking it:");
            for (int index = 0; index < ends.size(); index++) {
                say("  path " + (index + 1) + ":");
                printPath(ends.get(index));
                List<Object> loop = loops.get(ends.get(index));
                if (loop != null) {
                    List<String> names = new ArrayList<>();
                    loop.forEach(state -> names.add(spec.chartLabel(state)));
                    names.add(spec.chartLabel(loop.get(0)));
                    say("    then loops forever through: " + String.join("  ->  ", names));
                }
            }
        }
    }

    private void printPath(Object last) {
        List<Object> path = pathTo(last);
        printedPaths.put(last, path);
        for (int index = 0; index < path.size(); index++) {
            Object state = path.get(index);
            String step = arrivals.get(state).step();
            String shown = options.verbose() ? spec.chartLabel(state) + "  " + state : spec.chartLabel(state);
            say("    " + (index + 1) + ". " + (step == null ? "start" : step) + "  ->  " + shown);
        }
    }

    /** The path as the report printed it, so merging an earlier pass cannot redraw it along another route. */
    private List<Object> printedPath(Object last) {
        return printedPaths.getOrDefault(last, pathTo(last));
    }

    private List<Object> pathTo(Object last) {
        List<Object> path = new ArrayList<>();
        for (Object state = last; state != null; state = arrivals.get(state).from()) {
            path.add(state);
        }
        java.util.Collections.reverse(path);
        return path;
    }

    private List<String> chartLines = List.of();
    private String chartLegend = "";
    private static final String[] GROUP_COLORS = {"#c3e0ff", "#bfe3df", "#e3d5ff", "#f0dcbf", "#ffcbe6", "#e5d9ce", "#f0d3bf"};
    private static final Map<String, String> COLOR_NAMES = Map.of("#c3e0ff", "blue", "#bfe3df", "teal", "#e3d5ff", "purple",
            "#f0dcbf", "yellow", "#ffcbe6", "pink", "#e5d9ce", "tan", "#f0d3bf", "orange");

    private void warnAboutHiddenSteps(Map<String, String> chartIds, Set<String> startIds,
                                      Map<String, Set<String>> drawnOut, Set<String> leaveSomehow) {
        if (spec.hiddenSteps().isEmpty()) {
            return;
        }
        Set<String> reachable = new HashSet<>(startIds);
        ArrayDeque<String> queue = new ArrayDeque<>(startIds);
        while (!queue.isEmpty()) {
            for (String next : drawnOut.getOrDefault(queue.poll(), Set.of())) {
                if (reachable.add(next)) {
                    queue.add(next);
                }
            }
        }
        chartIds.forEach((label, id) -> {
            if (!reachable.contains(id)) {
                chartNote("hidden steps leave \"" + label + "\" with no arrow from the start. Show a step into it.");
            }
            if (leaveSomehow.contains(id) && !drawnOut.containsKey(id)) {
                chartNote("hidden steps leave \"" + label + "\" with no arrow out. Show a step out of it.");
            }
        });
    }

    private void writeReport(Path folder) throws IOException {
        List<String> lines = new ArrayList<>(List.of("# Check result", "", "```text"));
        lines.addAll(REPORT);
        lines.add("```");
        if (!chartLines.isEmpty()) {
            lines.addAll(List.of("", "A box is marked where a printed path ends, with what goes wrong and the path number: red (`bug:`) when the rule breaks in every state in the box, orange (`bug in some cases:`) when in some. Boxes the flow reaches after a break are not marked. Blue border: on a bug path."
                    + (chartLegend.isEmpty() ? "" : " " + chartLegend)
                    + (spec.hiddenSteps().isEmpty() ? "" : " Steps not drawn: " + String.join(", ", new java.util.TreeSet<>(spec.hiddenSteps())) + "."), "", "```mermaid"));
            lines.addAll(chartLines);
            lines.add("```");
        }
        List<String> notes = new ArrayList<>(CHART_NOTES);
        if (!pruneRules.isEmpty()) {
            notes.add("The chart is from the last rerun: it stops at the states that break "
                    + String.join(", ", new java.util.TreeSet<>(pruneRules)) + " and does not draw what follows them, except the paths printed before the rerun, which it draws and marks as printed.");
        }
        notes.add("A step that stays in one box is not drawn.");
        lines.add("");
        lines.add("Chart notes:");
        notes.forEach(note -> lines.add("- " + note));
        Files.createDirectories(folder);
        Files.write(folder.resolve("report.md"), lines);
    }

    private void writeRegionsChart(Path folder, Set<Object> drawn) throws IOException {
        List<String> regions = new ArrayList<>(spec.chartRegions(initialStates.get(0)).keySet());
        Map<String, Map<String, String>> ids = new LinkedHashMap<>();
        Map<String, Integer> statesPerBox = new HashMap<>();
        Map<String, Map<String, Integer>> breaksPerBox = new HashMap<>();
        Map<String, Set<Map<String, String>>> contextsAtBox = new HashMap<>();
        Map<String, Map<String, Set<Integer>>> startsPerBox = new HashMap<>();
        for (int index = 0; index < regions.size(); index++) {
            ids.put(regions.get(index), new LinkedHashMap<>());
        }
        for (Object state : drawn) {
            Map<String, String> labels = spec.chartRegions(state);
            for (String region : regions) {
                String label = labels.get(region);
                Map<String, String> regionIds = ids.get(region);
                regionIds.computeIfAbsent(label, ignored -> "r" + regions.indexOf(region) + "s" + regionIds.size());
                String box = region + "\u0000" + label;
                statesPerBox.merge(box, 1, Integer::sum);
                Map<String, Integer> breaks = breaksPerBox.computeIfAbsent(box, ignored -> new LinkedHashMap<>());
                rulesBrokenIn.getOrDefault(state, Set.of()).forEach(rule -> breaks.merge(rule, 1, Integer::sum));
                startsPerBox.computeIfAbsent(box, ignored -> new LinkedHashMap<>());
                contextsAtBox.computeIfAbsent(box, ignored -> new HashSet<>()).add(others(labels, region));
            }
        }
        for (Object state : drawn) {
            Map<String, String> labels = spec.chartRegions(state);
            Object previous = arrivals.get(state).from();
            Set<String> changed = new LinkedHashSet<>();
            if (previous != null) {
                Map<String, String> before = spec.chartRegions(previous);
                regions.stream().filter(region -> !before.get(region).equals(labels.get(region))).forEach(changed::add);
            }
            if (changed.isEmpty()) {
                changed.add(regions.get(0));
            }
            pathsEndingIn(state).forEach((rule, number) -> changed.forEach(region -> startsPerBox
                    .get(region + "\u0000" + labels.get(region)).computeIfAbsent(rule, ignored -> new TreeSet<>()).add(number)));
        }
        Set<String> hidden = spec.hiddenSteps();
        Map<String, Set<Map<String, String>>> arrowContexts = new LinkedHashMap<>();
        for (Object state : drawn) {
            Map<String, String> from = spec.chartRegions(state);
            for (Step<Object> step : spec.nextSteps(state)) {
                if (!drawn.contains(step.to()) || hidden.contains(step.label())) {
                    continue;
                }
                Map<String, String> to = spec.chartRegions(step.to());
                for (String region : regions) {
                    if (!from.get(region).equals(to.get(region))) {
                        String key = region + "\u0000" + from.get(region) + "\u0000" + to.get(region) + "\u0000" + step.label();
                        arrowContexts.computeIfAbsent(key, ignored -> new HashSet<>()).add(others(from, region));
                    }
                }
            }
        }
        Set<String> bugPathBoxes = new HashSet<>();
        pathEnds.values().forEach(ends -> ends.forEach(last -> printedPath(last).forEach(state ->
                spec.chartRegions(state).forEach((region, label) -> bugPathBoxes.add(region + "\u0000" + label)))));
        List<String> lines = new ArrayList<>();
        String title = spec.chartTitle();
        if (title != null) {
            lines.addAll(List.of("---", "title: " + quotedTitle(title), "---"));
        }
        lines.addAll(List.of("stateDiagram-v2",
                "classDef breaks fill:#ffecee,stroke:#e72e3b,stroke-width:3px,color:#cd2834",
                "classDef mayBreak fill:#fff3e6,stroke:#e8730c,stroke-width:3px,color:#b85a06",
                "classDef bugPath stroke:#1680f3,stroke-width:3px",
                "state \"" + escape(title == null ? "Flow" : title) + "\" as flow {"));
        List<String> classLines = new ArrayList<>();
        Set<String> laneMarks = new HashSet<>();
        Set<String> loopBoxes = new HashSet<>();
        loopStates.forEach(state -> spec.chartRegions(state).forEach((region, label) -> loopBoxes.add(region + "\u0000" + label)));
        int arrowCount = 0;
        for (int index = 0; index < regions.size(); index++) {
            String region = regions.get(index);
            if (index > 0) {
                lines.add("  --");
            }
            lines.add("  state \"" + escape(region) + "\" as r" + index + " {");
            for (Map.Entry<String, String> entry : ids.get(region).entrySet()) {
                String box = region + "\u0000" + entry.getKey();
                List<String> marks = new ArrayList<>();
                boolean anyFull = false;
                for (Map.Entry<String, Set<Integer>> start : startsPerBox.get(box).entrySet()) {
                    int breaking = breaksPerBox.get(box).getOrDefault(start.getKey(), 0);
                    anyFull |= breaking == statesPerBox.get(box);
                    marks.add(mark(start.getKey(), statesPerBox.get(box), breaking, start.getValue()));
                }
                lines.add("    " + entry.getValue() + " : " + escape(entry.getKey() + (marks.isEmpty() ? "" : " (" + String.join(", ", marks) + ")")));
                if (bugPathBoxes.contains(box)) {
                    classLines.add("class " + entry.getValue() + " bugPath");
                }
                if (!marks.isEmpty()) {
                    classLines.add("class " + entry.getValue() + (anyFull ? " breaks" : " mayBreak"));
                    laneMarks.add(anyFull ? "breaks" : "mayBreak");
                }
                if (loopBoxes.contains(box)) {
                    classLines.add("class " + entry.getValue() + " repeats");
                    laneMarks.add("repeats");
                }
                if (bugPathBoxes.contains(box)) {
                    laneMarks.add("bugPath");
                }
            }
            Set<String> starts = new LinkedHashSet<>();
            initialStates.stream().filter(drawn::contains)
                    .forEach(state -> starts.add(ids.get(region).get(spec.chartRegions(state).get(region))));
            starts.forEach(id -> lines.add("    [*] --> " + id));
            for (Map.Entry<String, Set<Map<String, String>>> arrow : arrowContexts.entrySet()) {
                String[] parts = arrow.getKey().split("\u0000", -1);
                if (!parts[0].equals(region)) {
                    continue;
                }
                String condition = condition(arrow.getValue(), contextsAtBox.get(region + "\u0000" + parts[1]));
                lines.add("    " + ids.get(region).get(parts[1]) + " --> " + ids.get(region).get(parts[2]) + " : " + escape(parts[3] + condition));
                arrowCount++;
            }
            lines.add("  }");
        }
        lines.add("}");
        lines.add("[*] --> flow");
        lines.add("classDef repeats stroke:#9b35d6,stroke-width:3px,stroke-dasharray:6 3");
        lines.add("classDef legend fill:#ffffff,stroke:#c9c9c9,color:#1c1c1c");
        addLegend(lines, classLines, laneMarks, Map.of());
        lines.addAll(classLines);
        Files.createDirectories(folder);
        Files.write(folder.resolve("chart.mmd"), lines);
        chartLines = lines;
        System.out.println("Chart: in " + folder.resolve("chart.mmd"));
        chartNote(regions.size() + " lanes, " + arrowCount + " arrows.");
        if (arrowCount > CHART_ARROW_WARNING) {
            chartNote("more than " + CHART_ARROW_WARNING + " arrows is hard to read. Coarsen chartRegions.");
        }
    }

    private static void addLegend(List<String> lines, List<String> classLines, Set<String> used, Map<String, String> groupColors) {
        List<String> legend = new ArrayList<>();
        if (used.contains("breaks")) {
            legend.add("red - a bug happens here");
        }
        if (used.contains("mayBreak")) {
            legend.add("orange - a bug can happen here, in some of the cases this box covers");
        }
        if (used.contains("bugPath")) {
            legend.add("blue border - on the way to a bug");
        }
        if (used.contains("repeats")) {
            legend.add("purple dashed - a loop the flow can never leave");
        }
        groupColors.forEach((group, color) -> legend.add(COLOR_NAMES.get(color) + " - " + group));
        if (!legend.isEmpty()) {
            lines.add("legend : Legend");
            legend.forEach(entry -> lines.add("legend : " + escape(entry)));
            classLines.add("class legend legend");
        }
    }

    private void writeNested(List<String> lines, Map<List<String>, List<String>> boxesUnder, List<String> parent, String indent) {
        boxesUnder.getOrDefault(parent, List.of()).forEach(box -> lines.add(indent + box));
        Set<String> children = new LinkedHashSet<>();
        for (List<String> path : boxesUnder.keySet()) {
            if (path.size() > parent.size() && path.subList(0, parent.size()).equals(parent)) {
                children.add(path.get(parent.size()));
            }
        }
        for (String child : children) {
            List<String> childPath = new ArrayList<>(parent);
            childPath.add(child);
            lines.add(indent + "state \"" + escape(child) + "\" as p" + Math.abs(childPath.hashCode()) + " {");
            writeNested(lines, boxesUnder, childPath, indent + "  ");
            lines.add(indent + "}");
        }
    }

    private Map<String, Integer> pathsEndingIn(Object state) {
        Map<String, Integer> paths = new LinkedHashMap<>();
        pathEnds.forEach((rule, ends) -> {
            int index = ends.indexOf(state);
            if (index >= 0) {
                paths.put(rule, index + 1);
            }
        });
        return paths;
    }

    private String mark(String rule, int states, int breaking, Set<Integer> paths) {
        List<String> numbers = paths.stream().sorted().map(String::valueOf).toList();
        return (states == breaking ? "bug: " : "bug in some cases: ") + inWords(rule) + " (path " + String.join(", ", numbers) + ")";
    }

    /** The rule as the chart shows it: the model's own words, or for the two built-in rules and a model without words, plain words. */
    private String inWords(String rule) {
        String words = spec.ruleInWords(rule);
        if (words != null && !words.isBlank()) {
            return words.strip();
        }
        if (rule.equals(NO_STUCK_STATE)) {
            return "stuck here, nothing moves it on";
        }
        if (rule.equals(CAN_ALWAYS_FINISH)) {
            return "can never finish from here";
        }
        String spaced = rule.replaceAll("(?<=[a-z0-9])(?=[A-Z])|(?<=[A-Z])(?=[A-Z][a-z])|[_-]+", " ").strip();
        return "breaks the rule '" + (spaced.isEmpty() ? rule : spaced.toLowerCase(java.util.Locale.ROOT)) + "'";
    }

    private static Map<String, String> others(Map<String, String> labels, String region) {
        Map<String, String> rest = new LinkedHashMap<>(labels);
        rest.remove(region);
        return rest;
    }

    private static String condition(Set<Map<String, String>> when, Set<Map<String, String>> all) {
        if (when.size() == all.size()) {
            return "";
        }
        List<String> parts = new ArrayList<>();
        for (String region : all.iterator().next().keySet()) {
            Set<String> during = new LinkedHashSet<>();
            Set<String> possible = new LinkedHashSet<>();
            when.forEach(context -> during.add(context.get(region)));
            all.forEach(context -> possible.add(context.get(region)));
            if (!during.equals(possible) && (during.size() == 1 || (during.size() == 2 && possible.size() >= 4))) {
                parts.add(region + " " + String.join(" or ", during));
            }
        }
        return parts.isEmpty() || parts.size() > 2 ? "" : " [when " + String.join(" and ", parts) + "]";
    }

    private Set<Object> statesToDraw() {
        Set<String> labels = new LinkedHashSet<>();
        boolean lanes = !initialStates.isEmpty() && spec.chartRegions(initialStates.get(0)) != null;
        arrivals.keySet().forEach(state -> {
            if (lanes) {
                spec.chartRegions(state).forEach((region, label) -> labels.add(region + ": " + label));
            } else {
                labels.add(spec.chartLabel(state));
            }
        });
        Set<Object> onBugPaths = new LinkedHashSet<>();
        pathEnds.values().forEach(ends -> ends.forEach(last -> onBugPaths.addAll(printedPath(last))));
        if (labels.size() <= CHART_STATE_BUDGET) {
            int arrows = countArrows(arrivals.keySet(), lanes);
            if (arrows <= CHART_ARROW_LIMIT || onBugPaths.isEmpty()) {
                return arrivals.keySet();
            }
            chartNote("the whole flow has " + arrows + " arrows, over the limit of " + CHART_ARROW_LIMIT
                    + ", so it draws only the bug paths. Coarsen chartLabel, or use chartRegions, to draw the whole flow.");
            return onBugPaths;
        }
        chartNote(labels.size() + " labels is over the budget of " + CHART_STATE_BUDGET
                + (onBugPaths.isEmpty() ? ", and no rule breaks, so no chart is written." : ", so it draws only the bug paths.")
                + " Coarsen chartLabel to draw the whole flow.");
        return onBugPaths;
    }

    private int countArrows(Set<Object> drawn, boolean lanes) {
        Set<String> arrows = new HashSet<>();
        Set<String> hidden = spec.hiddenSteps();
        for (Object state : drawn) {
            for (Step<Object> step : spec.nextSteps(state)) {
                if (!drawn.contains(step.to()) || hidden.contains(step.label())) {
                    continue;
                }
                if (lanes) {
                    Map<String, String> from = spec.chartRegions(state);
                    Map<String, String> to = spec.chartRegions(step.to());
                    from.forEach((region, label) -> {
                        if (!label.equals(to.get(region))) {
                            arrows.add(region + "\u0000" + label + "\u0000" + to.get(region) + "\u0000" + step.label());
                        }
                    });
                } else {
                    String from = spec.chartLabel(state);
                    String to = spec.chartLabel(step.to());
                    if (!from.equals(to)) {
                        arrows.add(from + "\u0000" + to + "\u0000" + step.label());
                    }
                }
            }
        }
        return arrows.size();
    }

    // Mermaid cannot color one arrow of a state diagram, so the arrows of each printed path
    // go out as comments, which scripts/render-svg.mjs colors in the SVG.
    private Set<String> bugPathArrows(Map<String, String> chartIds, Set<String> arrows) {
        Set<String> onPath = new LinkedHashSet<>();
        pathEnds.values().forEach(ends -> ends.forEach(last -> {
            List<Object> path = printedPath(last);
            if (path.isEmpty()) {
                return;
            }
            String start = "[*] --> " + chartIds.get(spec.chartLabel(path.get(0)));
            if (arrows.contains(start)) {
                onPath.add(start);
            }
            for (int i = 1; i < path.size(); i++) {
                Object before = path.get(i - 1);
                Object after = path.get(i);
                String from = chartIds.get(spec.chartLabel(before));
                String to = chartIds.get(spec.chartLabel(after));
                if (from == null || to == null || from.equals(to)) {
                    continue;
                }
                Arrival<Object> arrival = arrivals.get(after);
                if (arrival == null || arrival.step() == null || !before.equals(arrival.from())) {
                    continue;
                }
                String arrow = from + " --> " + to + " : " + escape(arrival.step());
                if (arrows.contains(arrow)) {
                    onPath.add(arrow);
                }
            }
        }));
        return onPath;
    }

    private void writeChart(Path folder) throws IOException {
        Set<Object> drawn = statesToDraw();
        if (drawn.isEmpty()) {
            return;
        }
        if (!initialStates.isEmpty() && spec.chartRegions(initialStates.get(0)) != null) {
            writeRegionsChart(folder, drawn);
            return;
        }
        Map<String, String> chartIds = new LinkedHashMap<>();
        Map<String, Integer> statesPerLabel = new HashMap<>();
        Map<String, Map<String, Integer>> breaksPerLabel = new HashMap<>();
        Map<String, Map<String, Set<Integer>>> startsPerLabel = new HashMap<>();
        for (Object state : drawn) {
            String label = spec.chartLabel(state);
            chartIds.computeIfAbsent(label, ignored -> "s" + chartIds.size());
            statesPerLabel.merge(label, 1, Integer::sum);
            Map<String, Integer> breaks = breaksPerLabel.computeIfAbsent(label, ignored -> new LinkedHashMap<>());
            rulesBrokenIn.getOrDefault(state, Set.of()).forEach(rule -> breaks.merge(rule, 1, Integer::sum));
            Map<String, Set<Integer>> starts = startsPerLabel.computeIfAbsent(label, ignored -> new LinkedHashMap<>());
            pathsEndingIn(state).forEach((rule, number) -> starts.computeIfAbsent(rule, ignored -> new TreeSet<>()).add(number));
        }
        Set<String> arrows = new LinkedHashSet<>();
        Set<String> startIds = new LinkedHashSet<>();
        for (Object state : initialStates) {
            if (drawn.contains(state)) {
                String id = chartIds.get(spec.chartLabel(state));
                arrows.add("[*] --> " + id);
                startIds.add(id);
            }
        }
        Set<String> hidden = spec.hiddenSteps();
        Map<String, Set<String>> drawnOut = new HashMap<>();
        Set<String> leaveSomehow = new HashSet<>();
        for (Object state : drawn) {
            String from = chartIds.get(spec.chartLabel(state));
            for (Step<Object> step : spec.nextSteps(state)) {
                String to = chartIds.get(spec.chartLabel(step.to()));
                if (drawn.contains(step.to()) && to == null) {
                    throw new ModelError(equalButDifferent(step.to()));
                }
                if (!drawn.contains(step.to()) || to.equals(from)) {
                    continue;
                }
                leaveSomehow.add(from);
                String arrow = from + " --> " + to + " : " + escape(step.label());
                if (!hidden.contains(step.label())) {
                    arrows.add(arrow);
                    drawnOut.computeIfAbsent(from, ignored -> new LinkedHashSet<>()).add(to);
                }
            }
        }
        warnAboutHiddenSteps(chartIds, startIds, drawnOut, leaveSomehow);
        Set<String> bugPathLabels = new HashSet<>();
        pathEnds.values().forEach(ends -> ends.forEach(last -> printedPath(last).forEach(state -> bugPathLabels.add(spec.chartLabel(state)))));
        Map<String, Set<String>> groupsOfLabel = new HashMap<>();
        for (Object state : drawn) {
            groupsOfLabel.computeIfAbsent(spec.chartLabel(state), ignored -> new HashSet<>()).add(String.valueOf(spec.chartGroup(state)));
        }
        Map<String, String> groupOfLabel = new HashMap<>();
        Set<String> mixedGroups = new HashSet<>();
        groupsOfLabel.forEach((label, groups) -> {
            if (groups.size() > 1) {
                mixedGroups.add(label);
            } else if (!groups.contains("null")) {
                groupOfLabel.put(label, groups.iterator().next());
            }
        });
        Map<String, String> groupColors = new LinkedHashMap<>();
        groupOfLabel.forEach((label, group) -> {
            if (group != null && !mixedGroups.contains(label)) {
                groupColors.computeIfAbsent(group, ignored -> GROUP_COLORS[groupColors.size() % GROUP_COLORS.length]);
            }
        });
        List<String> lines = new ArrayList<>();
        String title = spec.chartTitle();
        if (title != null) {
            lines.addAll(List.of("---", "title: " + quotedTitle(title), "---"));
        }
        lines.add("stateDiagram-v2");
        int groupIndex = 0;
        for (Map.Entry<String, String> color : groupColors.entrySet()) {
            lines.add("classDef group" + groupIndex++ + " fill:" + color.getValue() + ",color:#1c1c1c");
        }
        List<String> groupClasses = new ArrayList<>(groupColors.keySet());
        lines.addAll(List.of(
                "classDef breaks fill:#ffecee,stroke:#e72e3b,stroke-width:3px,color:#cd2834",
                "classDef mayBreak fill:#fff3e6,stroke:#e8730c,stroke-width:3px,color:#b85a06",
                "classDef bugPath stroke:#1680f3,stroke-width:3px",
                "classDef repeats stroke:#9b35d6,stroke-width:3px,stroke-dasharray:6 3",
                "classDef legend fill:#ffffff,stroke:#c9c9c9,color:#1c1c1c"));
        Set<String> loopLabels = new HashSet<>();
        loopStates.forEach(state -> loopLabels.add(spec.chartLabel(state)));
        Map<String, Set<List<String>>> parentsOfLabel = new HashMap<>();
        for (Object state : drawn) {
            parentsOfLabel.computeIfAbsent(spec.chartLabel(state), ignored -> new HashSet<>()).add(List.copyOf(spec.chartParents(state)));
        }
        Map<List<String>, List<String>> boxesUnder = new LinkedHashMap<>();
        List<String> classLines = new ArrayList<>();
        Set<String> used = new LinkedHashSet<>();
        chartIds.forEach((label, id) -> {
            List<String> marks = new ArrayList<>();
            boolean anyFull = false;
            for (Map.Entry<String, Set<Integer>> start : startsPerLabel.get(label).entrySet()) {
                int breaking = breaksPerLabel.get(label).getOrDefault(start.getKey(), 0);
                anyFull |= breaking == statesPerLabel.get(label);
                marks.add(mark(start.getKey(), statesPerLabel.get(label), breaking, start.getValue()));
            }
            Set<List<String>> parents = parentsOfLabel.get(label);
            List<String> parent = parents.size() == 1 ? parents.iterator().next() : List.of();
            boxesUnder.computeIfAbsent(parent, ignored -> new ArrayList<>())
                    .add(id + " : " + escape(label + (marks.isEmpty() ? "" : " (" + String.join(", ", marks) + ")")));
            String group = groupOfLabel.get(label);
            if (group != null && !mixedGroups.contains(label)) {
                classLines.add("class " + id + " group" + groupClasses.indexOf(group));
                used.add("group");
            }
            if (bugPathLabels.contains(label)) {
                classLines.add("class " + id + " bugPath");
                used.add("bugPath");
            }
            if (!marks.isEmpty()) {
                classLines.add("class " + id + (anyFull ? " breaks" : " mayBreak"));
                used.add(anyFull ? "breaks" : "mayBreak");
            }
            if (loopLabels.contains(label)) {
                classLines.add("class " + id + " repeats");
                used.add("repeats");
            }
        });
        writeNested(lines, boxesUnder, List.of(), "");
        chartLegend = groupColors.isEmpty() ? "" : "Phases: " + String.join(", ", groupColors.keySet().stream()
                .map(group -> group + " " + COLOR_NAMES.get(groupColors.get(group))).toList()) + ".";
        lines.addAll(arrows);
        addLegend(lines, classLines, used, used.contains("group") ? groupColors : Map.of());
        lines.addAll(classLines);
        bugPathArrows(chartIds, arrows).forEach(arrow -> lines.add("%% bugPath " + arrow));
        Files.createDirectories(folder);
        Files.write(folder.resolve("chart.mmd"), lines);
        chartLines = lines;
        System.out.println("Chart: in " + folder.resolve("chart.mmd"));
        chartNote(chartIds.size() + " boxes, " + arrows.size() + " arrows.");
        if (arrows.size() > CHART_ARROW_WARNING) {
            chartNote("more than " + CHART_ARROW_WARNING + " arrows is hard to read. Coarsen chartLabel.");
        }
    }
}
