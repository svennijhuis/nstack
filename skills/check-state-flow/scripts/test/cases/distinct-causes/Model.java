import java.util.List;
import java.util.Map;
import java.util.function.Predicate;

public final class Model implements ModelCheck.Spec<Model.State> {

    record State(String phase) {}

    @Override
    public List<State> initialStates() {
        return List.of(new State("idle"));
    }

    @Override
    public List<ModelCheck.Step<State>> nextSteps(State state) {
        return switch (state.phase()) {
            case "idle" -> List.of(
                    new ModelCheck.Step<>("push starts too early", new State("early")),
                    new ModelCheck.Step<>("ask for window 1", new State("asked")));
            case "asked" -> List.of(
                    new ModelCheck.Step<>("ask for window 2 while 1 is in flight", new State("replaced")));
            case "replaced" -> List.of(
                    new ModelCheck.Step<>("throw away the reply to window 1", new State("deep")));
            default -> List.of();
        };
    }

    @Override
    public Map<String, Predicate<State>> rules() {
        return Map.of("NoWastedWork", state -> !state.phase().equals("early") && !state.phase().equals("deep"));
    }

    @Override
    public boolean isFinished(State state) {
        return true;
    }

    @Override
    public String chartLabel(State state) {
        return state.phase();
    }
}
