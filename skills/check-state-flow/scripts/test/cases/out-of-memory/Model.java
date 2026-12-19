import java.util.*; import java.util.function.Predicate;
public class Model implements ModelCheck.Spec<Model.S> {
  record S(int n, List<Integer> log) {}
  public List<S> initialStates(){return List.of(new S(0, List.of()));}
  public List<ModelCheck.Step<S>> nextSteps(S s){
    List<Integer> longer = new ArrayList<>(s.log()); for (int i = 0; i < 4000; i++) longer.add(s.n() * 4000 + i);
    return List.of(new ModelCheck.Step<>("grow", new S(s.n() + 1, List.copyOf(longer))));
  }
  public Map<String,Predicate<S>> rules(){return Map.of();}
  public boolean isFinished(S s){return false;}
}
