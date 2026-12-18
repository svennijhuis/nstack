import java.util.*; import java.util.function.Predicate;
public class Model implements ModelCheck.Spec<Model.S> {
  record Row(int id, Object extra) {}
  record S(int n, List<Row> rows) {}
  public List<S> initialStates(){return List.of(new S(0, List.of()));}
  public List<ModelCheck.Step<S>> nextSteps(S s){
    if (s.n() >= 15000) return List.of();
    Object extra = s.n() > 12000 ? new int[] {s.n()} : "plain";
    return List.of(new ModelCheck.Step<>("next", new S(s.n() + 1, List.of(new Row(s.n(), extra)))));
  }
  public Map<String,Predicate<S>> rules(){return Map.of();}
  public boolean isFinished(S s){return s.n() == 15000;}
}
