import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.function.Predicate;

public final class Model implements ModelCheck.Spec<Model.State> {

    enum Phase { IDLE, READ, SAVED }

    record Client(Phase phase, int versionRead) {}

    record State(int version, int saves, Client alice, Client bob) {}

    @Override
    public List<State> initialStates() {
        Client idle = new Client(Phase.IDLE, 0);
        return List.of(new State(0, 0, idle, idle));
    }

    @Override
    public List<ModelCheck.Step<State>> nextSteps(State state) {
        List<ModelCheck.Step<State>> steps = new ArrayList<>();
        addStepsFor("Alice", state.alice(), state, steps);
        addStepsFor("Bob", state.bob(), state, steps);
        return steps;
    }

    private void addStepsFor(String name, Client client, State state, List<ModelCheck.Step<State>> steps) {
        switch (client.phase()) {
            case IDLE -> steps.add(new ModelCheck.Step<>(name + " opens the order",
                    with(state, name, new Client(Phase.READ, state.version()))));
            case READ -> steps.add(new ModelCheck.Step<>(name + " saves",
                    new State(client.versionRead() + 1, state.saves() + 1,
                            name.equals("Alice") ? new Client(Phase.SAVED, 0) : state.alice(),
                            name.equals("Bob") ? new Client(Phase.SAVED, 0) : state.bob())));
            case SAVED -> { }
        }
    }

    private State with(State state, String name, Client client) {
        return name.equals("Alice")
                ? new State(state.version(), state.saves(), client, state.bob())
                : new State(state.version(), state.saves(), state.alice(), client);
    }

    @Override
    public Map<String, Predicate<State>> rules() {
        return Map.of("NoLostUpdate", state -> state.version() == state.saves());
    }

    @Override
    public String ruleInWords(String rule) {
        return switch (rule) {
            case "NoLostUpdate" -> "one person's save is lost";
            default -> null;
        };
    }

    @Override
    public Map<String, Predicate<State>> mustReach() {
        return Map.of("HappyPath", state -> isFinished(state) && state.version() == 2);
    }

    @Override
    public boolean isFinished(State state) {
        return state.alice().phase() == Phase.SAVED && state.bob().phase() == Phase.SAVED;
    }

    @Override
    public String chartLabel(State state) {
        return "Alice " + inWords(state.alice()) + ", Bob " + inWords(state.bob());
    }

    @Override
    public String chartGroup(State state) {
        boolean anySaved = state.alice().phase() == Phase.SAVED || state.bob().phase() == Phase.SAVED;
        return anySaved ? "Saving" : "Editing";
    }

    @Override
    public String chartTitle() {
        return "Two people edit one order";
    }

    private String inWords(Client client) {
        return switch (client.phase()) {
            case IDLE -> "has not opened it";
            case READ -> "is editing";
            case SAVED -> "saved";
        };
    }
}
