import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Stream;
import javax.tools.ToolProvider;

public final class SelfTest {

    public static void main(String[] arguments) throws Exception {
        Path here = Path.of(arguments.length > 0 ? arguments[0] : ".").toAbsolutePath();
        Path checker = here.resolve("../ModelCheck.java").normalize();
        List<String> failures = new ArrayList<>();
        int cases = 0;
        try (Stream<Path> folders = Files.list(here.resolve("cases"))) {
            for (Path folder : folders.sorted().toList()) {
                cases++;
                List<String> problems = runCase(checker, folder);
                System.out.println((problems.isEmpty() ? "ok    " : "FAIL  ") + folder.getFileName());
                problems.forEach(problem -> System.out.println("      " + problem));
                if (!problems.isEmpty()) {
                    failures.add(folder.getFileName().toString());
                }
            }
        }
        System.out.println(cases - failures.size() + " of " + cases + " cases pass.");
        System.exit(failures.isEmpty() ? 0 : 1);
    }

    private static List<String> runCase(Path checker, Path folder) throws Exception {
        List<String> problems = new ArrayList<>();
        Path work = Files.createTempDirectory("selftest");
        Path classes = work.resolve("classes");
        Files.createDirectories(classes);
        int compiled = ToolProvider.getSystemJavaCompiler().run(null, null, null,
                "-d", classes.toString(), checker.toString(), folder.resolve("Model.java").toString());
        if (compiled != 0) {
            return List.of("does not compile");
        }
        List<String> jvmFlags = new ArrayList<>();
        List<String> checkerFlags = new ArrayList<>();
        int expectedExit = -1;
        List<String[]> expectations = new ArrayList<>();
        for (String line : Files.readAllLines(folder.resolve("expect.txt"))) {
            if (line.startsWith("args: ")) {
                for (String argument : line.substring(6).trim().split(" ")) {
                    (argument.startsWith("-D") || argument.startsWith("-X") ? jvmFlags : checkerFlags).add(argument);
                }
            } else if (line.startsWith("exit ")) {
                expectedExit = Integer.parseInt(line.substring(5).trim());
            } else if (!line.isBlank()) {
                int colon = line.indexOf(": ");
                expectations.add(new String[] {line.substring(0, colon), line.substring(colon + 2)});
            }
        }
        Run first = run(classes, work.resolve("chart1"), jvmFlags, checkerFlags);
        Run second = run(classes, work.resolve("chart2"), jvmFlags, checkerFlags);
        if (first.exit != expectedExit) {
            problems.add("exit " + first.exit + ", expected " + expectedExit);
        }
        for (String[] expectation : expectations) {
            boolean absent = expectation[0].endsWith("-not");
            String kind = absent ? expectation[0].substring(0, expectation[0].length() - 4) : expectation[0];
            String text = switch (kind) {
                case "out" -> first.output;
                case "chart" -> read(work.resolve("chart1/chart.mmd"));
                case "report" -> read(work.resolve("chart1/report.md"));
                default -> throw new IllegalArgumentException("unknown kind: " + expectation[0]);
            };
            if (text.contains(expectation[1]) == absent) {
                problems.add(kind + (absent ? " has: " : " lacks: ") + expectation[1]);
            }
        }
        if (!read(work.resolve("chart1/report.md")).equals(read(work.resolve("chart2/report.md")))) {
            problems.add("report.md differs between two runs");
        }
        return problems;
    }

    private record Run(int exit, String output) {}

    private static Run run(Path classes, Path out, List<String> jvmFlags, List<String> checkerFlags) throws Exception {
        List<String> command = new ArrayList<>(List.of(Path.of(System.getProperty("java.home"), "bin", "java").toString()));
        command.addAll(jvmFlags);
        command.addAll(List.of("-cp", classes.toString(), "ModelCheck"));
        command.addAll(checkerFlags);
        command.addAll(List.of("--out", out.toString()));
        Process process = new ProcessBuilder(command).redirectErrorStream(true).start();
        String output = new String(process.getInputStream().readAllBytes());
        return new Run(process.waitFor(), output);
    }

    private static String read(Path file) throws IOException {
        return Files.exists(file) ? Files.readString(file) : "";
    }
}
