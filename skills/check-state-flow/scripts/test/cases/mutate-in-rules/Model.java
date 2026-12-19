import java.util.*; import java.util.function.Predicate;
public class Model implements ModelCheck.Spec<Model.S> {
  record S(int n, List<Integer> seen) {}
  public List<S> initialStates(){return List.of(new S(0, new ArrayList<>()));}
  public List<ModelCheck.Step<S>> nextSteps(S s){return s.n() < 2 ? List.of(new ModelCheck.Step<>("next", new S(s.n() + 1, new ArrayList<>()))) : List.of();}
  public Map<String,Predicate<S>> rules(){return Map.of("Marks", s -> s.seen().add(1));}
  public boolean isFinished(S s){return s.n() == 2;}
}
