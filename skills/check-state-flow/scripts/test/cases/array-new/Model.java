import java.util.*; import java.util.function.Predicate;
public class Model implements ModelCheck.Spec<Model.S> {
  record S(int step, int[] rows) {}
  public List<S> initialStates(){return List.of(new S(0, null));}
  public List<ModelCheck.Step<S>> nextSteps(S s){
    if (s.step() >= 2) return List.of();
    int[] rows = s.rows() == null ? new int[] {0} : s.rows().clone(); rows[0]++;
    return List.of(new ModelCheck.Step<>("inc", new S(s.step() + 1, rows)));
  }
  public Map<String,Predicate<S>> rules(){return Map.of();}
  public boolean isFinished(S s){return s.step() >= 2;}
}
