import java.util.*; import java.util.function.Predicate;
// Twenty rows in a List; only the 20th holds an array.
public class Model implements ModelCheck.Spec<Model.S> {
  record Row(int id, Object data) {}
  record S(List<Row> rows) {}
  public List<S> initialStates(){
    List<Row> rows = new ArrayList<>();
    for (int i = 0; i < 19; i++) rows.add(new Row(i, "x"));
    rows.add(new Row(19, new int[]{1}));
    return List.of(new S(List.copyOf(rows)));}
  public List<ModelCheck.Step<S>> nextSteps(S s){return List.of();}
  public Map<String,Predicate<S>> rules(){return Map.of("Ok", s -> true);}
  public boolean isFinished(S s){return true;}
}
