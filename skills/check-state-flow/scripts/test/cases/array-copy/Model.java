import java.util.*; import java.util.function.Predicate;
public class Model implements ModelCheck.Spec<Model.S> {
  record S(int[] rows) {}
  public List<S> initialStates(){return List.of(new S(new int[] {0}));}
  public List<ModelCheck.Step<S>> nextSteps(S s){
    if (s.rows()[0] >= 2) return List.of();
    int[] copy = s.rows().clone(); copy[0]++;
    return List.of(new ModelCheck.Step<>("inc", new S(copy)));
  }
  public Map<String,Predicate<S>> rules(){return Map.of();}
  public boolean isFinished(S s){return s.rows()[0] >= 2;}
}
