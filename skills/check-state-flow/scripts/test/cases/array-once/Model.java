import java.util.*; import java.util.function.Predicate;
public class Model implements ModelCheck.Spec<Model.S> {
  record S(int n, Object extra) {}
  public List<S> initialStates(){return List.of(new S(0, null));}
  public List<ModelCheck.Step<S>> nextSteps(S s){
    if (s.n() >= 10_005) return List.of();
    int next = s.n() + 1;
    return List.of(new ModelCheck.Step<>("next", new S(next, next == 10_001 ? new int[] {1} : null)));
  }
  public Map<String,Predicate<S>> rules(){return Map.of();}
  public boolean isFinished(S s){return s.n() >= 10_005;}
}
