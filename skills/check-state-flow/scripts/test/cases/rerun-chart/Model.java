import java.util.*; import java.util.function.Predicate;
public class Model implements ModelCheck.Spec<Model.S> {
  public record S(int n, int phase) {}
  public List<S> initialStates(){return List.of(new S(0, 0));}
  public List<ModelCheck.Step<S>> nextSteps(S s){
    List<ModelCheck.Step<S>> steps = new ArrayList<>();
    if (s.phase() == 0) { steps.add(new ModelCheck.Step<>("count", new S(s.n() + 1, 0))); steps.add(new ModelCheck.Step<>("slip", new S(s.n(), 1))); }
    if (s.phase() == 1) { steps.add(new ModelCheck.Step<>("slip further", new S(s.n(), 2))); }
    return steps;
  }
  public Map<String,Predicate<S>> rules(){return Map.of("NoSlip", s -> s.phase() < 1, "NoDeepSlip", s -> s.phase() < 2);}
  public boolean isFinished(S s){return true;}
  public String chartLabel(S s){return switch (s.phase()) { case 0 -> "counting"; case 1 -> "slipped"; default -> "slipped further"; };}
}
