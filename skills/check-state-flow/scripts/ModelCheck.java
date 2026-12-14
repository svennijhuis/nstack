import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.HashMap;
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

        default Set<String> hiddenSteps() {
            return Set.of();
        }

        default boolean isFinished(S state) {
            return false;
        }

        default Map<String, Predicate<S>> mustReach() {
            return Map.of();
        }
    }

    public record Step<S>(String label, S to) {}

    private record Arrival<S>(S from, String step) {}

    private record Options(Path chartFolder, int stateLimit, int pathsPerRule, boolean verbose) {}

    private static final int EXIT_ALL_RULES_HOLD = 0;
    private static final int EXIT_RULE_BROKEN = 1;
    private static final int EXIT_INCOMPLETE = 2;
    private static final String NO_STUCK_STATE = "NoStuckState";
    private static final String CAN_ALWAYS_FINISH = "CanAlwaysFinish";
    private static final int CHART_STATE_BUDGET = 40;
    private static final int CHART_ARROW_WARNING = 30;

    public static void main(String[] arguments) throws Exception {
        Options options = parseOptions(arguments);
        Spec<Object> spec = loadModel();
        System.exit(new ModelCheck(spec, options).run());
    }

    private static Options parseOptions(String[] arguments) {
        Path chartFolder = null;
        int stateLimit = 1_000_000;
        int pathsPerRule = 3;
        boolean verbose = false;
        for (int index = 0; index < arguments.length; index++) {
            switch (arguments[index]) {
                case "--out" -> chartFolder = Path.of(arguments[++index]);
                case "--max-states" -> stateLimit = Integer.parseInt(arguments[++index]);
                case "--paths" -> pathsPerRule = Integer.parseInt(arguments[++index]);
                case "--verbose" -> verbose = true;
                default -> throw new IllegalArgumentException("unknown option: " + arguments[index]);
            }
        }
        return new Options(chartFolder, stateLimit, pathsPerRule, verbose);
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
    private final Map<String, Integer> brokenStateCounts = new HashMap<>();
    private final Map<Object, Set<String>> rulesBrokenIn = new HashMap<>();
    private final List<Object> initialStates = new ArrayList<>();
    private final Map<Object, List<Object>> predecessors = new HashMap<>();
    private boolean anyStateFinished;
    private final Set<String> reached = new HashSet<>();

    private ModelCheck(Spec<Object> spec, Options options) {
        this.spec = spec;
        this.options = options;
    }

    private int run() throws IOException {
        long startedAt = System.nanoTime();
        boolean complete = explore();
        if (complete) {
            checkEveryStateCanFinish();
        }
        long milliseconds = (System.nanoTime() - startedAt) / 1_000_000;
        printReport(complete, milliseconds);
        if (options.chartFolder() != null) {
            writeChart(options.chartFolder());
            writeReport(options.chartFolder());
        }
        if (!complete) {
            return EXIT_INCOMPLETE;
        }
        boolean allReached = reached.containsAll(spec.mustReach().keySet());
        if (!pathEnds.isEmpty() || !allReached) {
            return EXIT_RULE_BROKEN;
        }
        return anyStateFinished ? EXIT_ALL_RULES_HOLD : EXIT_INCOMPLETE;
    }

    private boolean explore() {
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
            recordBrokenRules(state);
            spec.mustReach().forEach((goal, matches) -> {
                if (matches.test(state)) {
                    reached.add(goal);
                }
            });
            if (steps.isEmpty() && !spec.isFinished(state)) {
                recordBreak(NO_STUCK_STATE, state);
            }
            for (Step<Object> step : steps) {
                predecessors.computeIfAbsent(step.to(), ignored -> new ArrayList<>()).add(state);
                if (arrivals.containsKey(step.to())) {
                    continue;
                }
                if (arrivals.size() >= options.stateLimit()) {
                    return false;
                }
                arrivals.put(step.to(), new Arrival<>(state, step.label()));
                queue.add(step.to());
            }
        }
        return true;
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
    }

    private void recordBrokenRules(Object state) {
        spec.rules().forEach((rule, holds) -> {
            if (!holds.test(state)) {
                recordBreak(rule, state);
            }
        });
    }

    private void recordBreak(String rule, Object state) {
        rulesBrokenIn.computeIfAbsent(state, ignored -> new LinkedHashSet<>()).add(rule);
        brokenStateCounts.merge(rule, 1, Integer::sum);
        List<Object> ends = pathEnds.computeIfAbsent(rule, ignored -> new ArrayList<>());
        Object previous = arrivals.get(state).from();
        if (previous != null && rulesBrokenIn.getOrDefault(previous, Set.of()).contains(rule)) {
            return;
        }
        String kind = pathKind(state);
        boolean newKind = pathEndKinds.computeIfAbsent(rule, ignored -> new HashSet<>()).add(kind);
        if (newKind && ends.size() < options.pathsPerRule()) {
            ends.add(state);
        }
    }

    private String pathKind(Object last) {
        List<String> parts = new ArrayList<>();
        String previousLabel = null;
        for (Object state : pathTo(last)) {
            String label = spec.chartLabel(state);
            if (!label.equals(previousLabel)) {
                parts.add(label);
                previousLabel = label;
            }
        }
        parts.add(arrivals.get(last).step());
        return String.join(" | ", parts);
    }

    private List<String> allRules() {
        List<String> rules = new ArrayList<>(spec.rules().keySet());
        rules.add(NO_STUCK_STATE);
        rules.add(CAN_ALWAYS_FINISH);
        return rules;
    }

    private final List<String> report = new ArrayList<>();

    private void say(String line) {
        System.out.println(line);
        report.add(line);
    }

    private void printReport(boolean complete, long milliseconds) {
        say(arrivals.size() + " states explored in " + milliseconds + " ms.");
        if (!complete) {
            say("Stopped at the state limit: rules that hold so far are not proven. Make the model smaller.");
        }
        for (String goal : spec.mustReach().keySet()) {
            say((reached.contains(goal) ? "REACHED " : complete ? "NEVER   " : "UNKNOWN ") + goal);
        }
        for (String rule : allRules()) {
            List<Object> ends = pathEnds.get(rule);
            if (ends == null && rule.equals(CAN_ALWAYS_FINISH) && complete && !anyStateFinished) {
                say("UNKNOWN " + rule + ": isFinished is never true, so no state can finish. Define isFinished.");
                continue;
            }
            if (ends == null) {
                say((complete ? "HOLDS   " : "UNKNOWN ") + rule);
                continue;
            }
            say("BROKEN  " + rule + " in " + brokenStateCounts.get(rule) + (brokenStateCounts.get(rule) == 1 ? " state." : " states.") + " Shortest path to each place it starts breaking:");
            for (int index = 0; index < ends.size(); index++) {
                say("  path " + (index + 1) + ":");
                printPath(ends.get(index));
            }
        }
    }

    private void printPath(Object last) {
        List<Object> path = pathTo(last);
        for (int index = 0; index < path.size(); index++) {
            Object state = path.get(index);
            String step = arrivals.get(state).step();
            String shown = options.verbose() ? spec.chartLabel(state) + "  " + state : spec.chartLabel(state);
            say("    " + (index + 1) + ". " + (step == null ? "start" : step) + "  ->  " + shown);
        }
    }

    private List<Object> pathTo(Object last) {
        List<Object> path = new ArrayList<>();
        for (Object state = last; state != null; state = arrivals.get(state).from()) {
            path.add(0, state);
        }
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
                System.out.println("Chart: hidden steps leave \"" + label + "\" with no arrow from the start. Show a step into it.");
            }
            if (leaveSomehow.contains(id) && !drawnOut.containsKey(id)) {
                System.out.println("Chart: hidden steps leave \"" + label + "\" with no arrow out. Show a step out of it.");
            }
        });
    }

    private void writeReport(Path folder) throws IOException {
        List<String> lines = new ArrayList<>(List.of("# Check result", "", "```text"));
        lines.addAll(report);
        lines.add("```");
        if (!chartLines.isEmpty()) {
            lines.addAll(List.of("", "Red: a rule breaks in every state in the box. Orange: in some. Blue border: on a bug path."
                    + (chartLegend.isEmpty() ? "" : " " + chartLegend)
                    + (spec.hiddenSteps().isEmpty() ? "" : " Steps not drawn: " + String.join(", ", spec.hiddenSteps()) + "."), "", "```mermaid"));
            lines.addAll(chartLines);
            lines.add("```");
        }
        Files.createDirectories(folder);
        Files.write(folder.resolve("report.md"), lines);
    }

    private Set<Object> statesToDraw() {
        Set<String> labels = new LinkedHashSet<>();
        arrivals.keySet().forEach(state -> labels.add(spec.chartLabel(state)));
        if (labels.size() <= CHART_STATE_BUDGET) {
            return arrivals.keySet();
        }
        Set<Object> onBugPaths = new LinkedHashSet<>();
        pathEnds.values().forEach(ends -> ends.forEach(last -> onBugPaths.addAll(pathTo(last))));
        System.out.println("Chart: " + labels.size() + " labels is over the budget of " + CHART_STATE_BUDGET
                + (onBugPaths.isEmpty() ? ", and no rule breaks, so no chart is written." : ", so it draws only the bug paths.")
                + " Coarsen chartLabel to draw the whole flow.");
        return onBugPaths;
    }

    private void writeChart(Path folder) throws IOException {
        Set<Object> drawn = statesToDraw();
        if (drawn.isEmpty()) {
            return;
        }
        Map<String, String> chartIds = new LinkedHashMap<>();
        Map<String, Integer> statesPerLabel = new HashMap<>();
        Map<String, Map<String, Integer>> breaksPerLabel = new HashMap<>();
        for (Object state : drawn) {
            String label = spec.chartLabel(state);
            chartIds.computeIfAbsent(label, ignored -> "s" + chartIds.size());
            statesPerLabel.merge(label, 1, Integer::sum);
            Map<String, Integer> breaks = breaksPerLabel.computeIfAbsent(label, ignored -> new LinkedHashMap<>());
            rulesBrokenIn.getOrDefault(state, Set.of()).forEach(rule -> breaks.merge(rule, 1, Integer::sum));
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
                if (!drawn.contains(step.to()) || to.equals(from)) {
                    continue;
                }
                leaveSomehow.add(from);
                String arrow = from + " --> " + to + " : " + step.label();
                if (!hidden.contains(step.label())) {
                    arrows.add(arrow);
                    drawnOut.computeIfAbsent(from, ignored -> new LinkedHashSet<>()).add(to);
                }
            }
        }
        warnAboutHiddenSteps(chartIds, startIds, drawnOut, leaveSomehow);
        Set<String> bugPathLabels = new HashSet<>();
        pathEnds.values().forEach(ends -> ends.forEach(last -> pathTo(last).forEach(state -> bugPathLabels.add(spec.chartLabel(state)))));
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
            lines.addAll(List.of("---", "title: " + title, "---"));
        }
        lines.add("stateDiagram-v2");
        int groupIndex = 0;
        for (Map.Entry<String, String> color : groupColors.entrySet()) {
            lines.add("classDef group" + groupIndex++ + " fill:" + color.getValue());
        }
        List<String> groupClasses = new ArrayList<>(groupColors.keySet());
        lines.addAll(List.of(
                "classDef breaks fill:#ffecee,stroke:#e72e3b,stroke-width:3px,color:#cd2834",
                "classDef mayBreak fill:#fff3e6,stroke:#e8730c,stroke-width:3px,color:#b85a06",
                "classDef bugPath stroke:#1680f3,stroke-width:3px"));
        chartIds.forEach((label, id) -> {
            List<String> marks = new ArrayList<>();
            boolean anyFull = false;
            for (Map.Entry<String, Integer> broken : breaksPerLabel.get(label).entrySet()) {
                boolean all = broken.getValue().equals(statesPerLabel.get(label));
                anyFull |= all;
                marks.add((all ? "breaks " : "may break ") + broken.getKey());
            }
            lines.add(id + " : " + label + (marks.isEmpty() ? "" : " (" + String.join("; ", marks) + ")"));
            String group = groupOfLabel.get(label);
            if (group != null && !mixedGroups.contains(label)) {
                lines.add("class " + id + " group" + groupClasses.indexOf(group));
            }
            if (bugPathLabels.contains(label)) {
                lines.add("class " + id + " bugPath");
            }
            if (!marks.isEmpty()) {
                lines.add("class " + id + (anyFull ? " breaks" : " mayBreak"));
            }
        });
        chartLegend = groupColors.isEmpty() ? "" : "Phases: " + String.join(", ", groupColors.keySet().stream()
                .map(group -> group + " " + COLOR_NAMES.get(groupColors.get(group))).toList()) + ".";
        lines.addAll(arrows);
        Files.createDirectories(folder);
        Files.write(folder.resolve("chart.mmd"), lines);
        chartLines = lines;
        System.out.println("Chart: " + chartIds.size() + " boxes, " + arrows.size() + " arrows, in " + folder.resolve("chart.mmd"));
        if (arrows.size() > CHART_ARROW_WARNING) {
            System.out.println("Chart: more than " + CHART_ARROW_WARNING + " arrows is hard to read. Coarsen chartLabel.");
        }
    }
}
