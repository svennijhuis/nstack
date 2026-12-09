import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.HashMap;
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

        default boolean isFinished(S state) {
            return false;
        }
    }

    public record Step<S>(String label, S to) {}

    private record Arrival<S>(S from, String step) {}

    private record Options(Path chartFolder, int stateLimit) {}

    private static final int EXIT_ALL_RULES_HOLD = 0;
    private static final int EXIT_RULE_BROKEN = 1;
    private static final int EXIT_INCOMPLETE = 2;
    private static final String NO_STUCK_STATE = "NoStuckState";
    private static final int CHART_STATE_BUDGET = 40;
    private static final int CHART_ARROW_TARGET = 20;

    public static void main(String[] arguments) throws Exception {
        Options options = parseOptions(arguments);
        Spec<Object> spec = loadModel();
        System.exit(new ModelCheck().run(spec, options));
    }

    private static Options parseOptions(String[] arguments) {
        Path chartFolder = null;
        int stateLimit = 1_000_000;
        for (int index = 0; index < arguments.length; index++) {
            switch (arguments[index]) {
                case "--out" -> chartFolder = Path.of(arguments[++index]);
                case "--max-states" -> stateLimit = Integer.parseInt(arguments[++index]);
                default -> throw new IllegalArgumentException("unknown option: " + arguments[index]);
            }
        }
        return new Options(chartFolder, stateLimit);
    }

    @SuppressWarnings("unchecked")
    private static Spec<Object> loadModel() throws ReflectiveOperationException {
        return (Spec<Object>) Class.forName("Model").getDeclaredConstructor().newInstance();
    }

    private final Map<Object, Arrival<Object>> arrivals = new HashMap<>();
    private final Map<String, Object> firstBreak = new LinkedHashMap<>();
    private final Map<Object, Set<String>> rulesBrokenIn = new HashMap<>();
    private final List<Object> initialStates = new ArrayList<>();

    private int run(Spec<Object> spec, Options options) throws IOException {
        boolean complete = explore(spec, options.stateLimit());
        printReport(spec, complete);
        if (options.chartFolder() != null) {
            writeChart(spec, options.chartFolder());
        }
        if (!complete) {
            return EXIT_INCOMPLETE;
        }
        return firstBreak.isEmpty() ? EXIT_ALL_RULES_HOLD : EXIT_RULE_BROKEN;
    }

    private boolean explore(Spec<Object> spec, int stateLimit) {
        ArrayDeque<Object> queue = new ArrayDeque<>();
        for (Object state : spec.initialStates()) {
            if (arrivals.putIfAbsent(state, new Arrival<>(null, null)) == null) {
                initialStates.add(state);
                queue.add(state);
            }
        }
        while (!queue.isEmpty()) {
            Object state = queue.poll();
            List<Step<Object>> steps = spec.nextSteps(state);
            recordBrokenRules(spec, state);
            if (steps.isEmpty() && !spec.isFinished(state)) {
                recordBreak(NO_STUCK_STATE, state);
            }
            for (Step<Object> step : steps) {
                if (arrivals.containsKey(step.to())) {
                    continue;
                }
                if (arrivals.size() >= stateLimit) {
                    return false;
                }
                arrivals.put(step.to(), new Arrival<>(state, step.label()));
                queue.add(step.to());
            }
        }
        return true;
    }

    private void recordBrokenRules(Spec<Object> spec, Object state) {
        spec.rules().forEach((rule, holds) -> {
            if (!holds.test(state)) {
                recordBreak(rule, state);
            }
        });
    }

    private void recordBreak(String rule, Object state) {
        firstBreak.putIfAbsent(rule, state);
        rulesBrokenIn.computeIfAbsent(state, ignored -> new LinkedHashSet<>()).add(rule);
    }

    private List<String> allRules(Spec<Object> spec) {
        List<String> rules = new ArrayList<>(spec.rules().keySet());
        rules.add(NO_STUCK_STATE);
        return rules;
    }

    private void printReport(Spec<Object> spec, boolean complete) {
        System.out.println(arrivals.size() + " states explored.");
        if (!complete) {
            System.out.println("Stopped at the state limit: rules that hold so far are not proven. Make the model smaller.");
        }
        for (String rule : allRules(spec)) {
            Object broken = firstBreak.get(rule);
            if (broken == null) {
                System.out.println((complete ? "HOLDS   " : "UNKNOWN ") + rule);
            } else {
                System.out.println("BROKEN  " + rule + ", shortest path:");
                printPath(spec, broken);
            }
        }
    }

    private void printPath(Spec<Object> spec, Object last) {
        List<String> lines = new ArrayList<>();
        for (Object state : pathTo(last)) {
            Arrival<Object> arrival = arrivals.get(state);
            String how = arrival.step() == null ? "start" : arrival.step();
            lines.add(how + "  ->  " + state + "  [" + spec.chartLabel(state) + "]");
        }
        for (int index = 0; index < lines.size(); index++) {
            System.out.println("  " + (index + 1) + ". " + lines.get(index));
        }
    }

    private List<Object> pathTo(Object last) {
        List<Object> path = new ArrayList<>();
        for (Object state = last; state != null; state = arrivals.get(state).from()) {
            path.add(0, state);
        }
        return path;
    }

    private Set<Object> statesToDraw(Spec<Object> spec) {
        Set<String> labels = new LinkedHashSet<>();
        arrivals.keySet().forEach(state -> labels.add(spec.chartLabel(state)));
        if (labels.size() <= CHART_STATE_BUDGET) {
            return arrivals.keySet();
        }
        Set<Object> onBugPaths = new LinkedHashSet<>();
        firstBreak.values().forEach(last -> onBugPaths.addAll(pathTo(last)));
        System.out.println("Chart: " + labels.size() + " labels is over the budget of " + CHART_STATE_BUDGET
                + ", so it draws only the bug paths. Coarsen chartLabel to see the whole flow.");
        return onBugPaths;
    }

    private void writeChart(Spec<Object> spec, Path folder) throws IOException {
        Set<Object> drawn = statesToDraw(spec);
        Map<String, String> chartIds = new LinkedHashMap<>();
        Map<String, Set<String>> brokenByLabel = new HashMap<>();
        Map<String, Boolean> everyStateBreaks = new HashMap<>();
        Set<String> arrows = new LinkedHashSet<>();
        Set<String> starts = new LinkedHashSet<>();
        for (Object state : drawn) {
            String label = spec.chartLabel(state);
            chartIds.computeIfAbsent(label, ignored -> "s" + chartIds.size());
            brokenByLabel.computeIfAbsent(label, ignored -> new LinkedHashSet<>())
                    .addAll(rulesBrokenIn.getOrDefault(state, Set.of()));
            everyStateBreaks.merge(label, rulesBrokenIn.containsKey(state), Boolean::logicalAnd);
        }
        for (Object state : initialStates) {
            if (!drawn.contains(state)) {
                continue;
            }
            starts.add("[*] --> " + chartIds.get(spec.chartLabel(state)));
        }
        for (Object state : drawn) {
            String from = chartIds.get(spec.chartLabel(state));
            for (Step<Object> step : spec.nextSteps(state)) {
                String to = chartIds.get(spec.chartLabel(step.to()));
                if (drawn.contains(step.to()) && !to.equals(from)) {
                    arrows.add(from + " --> " + to + " : " + step.label());
                }
            }
        }
        List<String> lines = new ArrayList<>(List.of("stateDiagram-v2", "classDef breaks fill:#fdd,stroke:#c00"));
        chartIds.forEach((label, id) -> {
            Set<String> broken = brokenByLabel.get(label);
            String verb = everyStateBreaks.get(label) ? "breaks " : "may break ";
            String marked = broken.isEmpty() ? label : label + " (" + verb + String.join(", ", broken) + ")";
            lines.add(id + " : " + marked);
            if (!broken.isEmpty()) {
                lines.add("class " + id + " breaks");
            }
        });
        lines.addAll(starts);
        lines.addAll(arrows);
        Files.createDirectories(folder);
        Files.write(folder.resolve("chart.mmd"), lines);
        System.out.println("Chart: " + chartIds.size() + " states, " + arrows.size() + " arrows, in " + folder.resolve("chart.mmd"));
        if (arrows.size() > CHART_ARROW_TARGET) {
            System.out.println("Chart: more than " + CHART_ARROW_TARGET + " arrows is hard to read. Coarsen chartLabel.");
        }
    }
}
