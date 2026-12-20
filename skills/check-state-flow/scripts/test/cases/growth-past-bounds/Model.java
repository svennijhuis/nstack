import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.function.Predicate;

/**
 * Minimal case: the growth report after the state limit counts states that are past withinBounds.
 * `n` is bounded by withinBounds (n <= 2), but the report lists "State.n: ..., 3" as still growing and
 * advises to "bound it with withinBounds", which is already done. `a` is just a long counter that makes
 * the run hit --max-states.
 */
public final class Model implements ModelCheck.Spec<Model.State> {
    record State(int a, int n) {}

    public List<State> initialStates() { return List.of(new State(0, 0)); }

    public List<ModelCheck.Step<State>> nextSteps(State s) {
        List<ModelCheck.Step<State>> out = new ArrayList<>();
        if (s.a() < 100000) out.add(new ModelCheck.Step<>("tick", new State(s.a() + 1, s.n())));
        if (s.a() >= 6 * (s.n() + 1)) out.add(new ModelCheck.Step<>("bump", new State(s.a(), s.n() + 1)));
        return out;
    }

    public boolean withinBounds(State s) { return s.n() <= 2; }

    public Map<String, Predicate<State>> rules() { return Map.of("Ok", s -> true); }

    public boolean isFinished(State s) { return true; }
}
