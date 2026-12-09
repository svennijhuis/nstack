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
    }

    public record Step<S>(String label, S to) {}

    private record Arrival<S>(S from, String step) {}

    private record Options(Path chartFolder, int stateLimit) {}

    private static final int EXIT_ALL_RULES_HOLD = 0;
    private static final int EXIT_RULE_BROKEN = 1;
    private static final int EXIT_INCOMPLETE = 2;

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
            recordBrokenRules(spec, state);
            for (Step<Object> step : spec.nextSteps(state)) {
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
                firstBreak.putIfAbsent(rule, state);
                rulesBrokenIn.computeIfAbsent(state, ignored -> new LinkedHashSet<>()).add(rule);
            }
        });
    }

    private void printReport(Spec<Object> spec, boolean complete) {
        System.out.println(arrivals.size() + " states explored.");
        if (!complete) {
            System.out.println("Stopped at the state limit: rules that hold so far are not proven. Make the model smaller.");
        }
        for (String rule : spec.rules().keySet()) {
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
        for (Object state = last; state != null; state = arrivals.get(state).from()) {
            Arrival<Object> arrival = arrivals.get(state);
            String how = arrival.step() == null ? "start" : arrival.step();
            lines.add(0, how + "  ->  " + state + "  [" + spec.chartLabel(state) + "]");
        }
        for (int index = 0; index < lines.size(); index++) {
            System.out.println("  " + (index + 1) + ". " + lines.get(index));
        }
    }

    private void writeChart(Spec<Object> spec, Path folder) throws IOException {
        Map<String, String> chartIds = new LinkedHashMap<>();
        Map<String, Set<String>> brokenByLabel = new HashMap<>();
        Map<String, Boolean> everyStateBreaks = new HashMap<>();
        Set<String> arrows = new LinkedHashSet<>();
        Set<String> starts = new LinkedHashSet<>();
        for (Object state : arrivals.keySet()) {
            String label = spec.chartLabel(state);
            chartIds.computeIfAbsent(label, ignored -> "s" + chartIds.size());
            brokenByLabel.computeIfAbsent(label, ignored -> new LinkedHashSet<>())
                    .addAll(rulesBrokenIn.getOrDefault(state, Set.of()));
            everyStateBreaks.merge(label, rulesBrokenIn.containsKey(state), Boolean::logicalAnd);
        }
        for (Object state : initialStates) {
            starts.add("[*] --> " + chartIds.get(spec.chartLabel(state)));
        }
        for (Object state : arrivals.keySet()) {
            String from = chartIds.get(spec.chartLabel(state));
            for (Step<Object> step : spec.nextSteps(state)) {
                String to = chartIds.get(spec.chartLabel(step.to()));
                if (to != null && !to.equals(from)) {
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
    }
}
