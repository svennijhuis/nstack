import java.util.*; import java.util.function.Predicate;
public class Model implements ModelCheck.Spec<Model.S> {
  record S(int step, int[] rows) {}
  private final int[] shared = {0};
  public List<S> initialStates(){return List.of(new S(0, shared));}
  public List<ModelCheck.Step<S>> nextSteps(S s){
    if (s.step() >= 2) return List.of();
    s.rows()[0]++;
    return List.of(new ModelCheck.Step<>("inc", new S(s.step() + 1, s.rows())));
  }
  public Map<String,Predicate<S>> rules(){return Map.of("NonNegative", s -> s.rows()[0] >= 0);}
  public boolean isFinished(S s){return s.step() >= 2;}
}
