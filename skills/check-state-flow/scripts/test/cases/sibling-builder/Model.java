import java.util.*; import java.util.function.Predicate;
public class Model implements ModelCheck.Spec<Model.S> {
  record S(List<String> who) {}
  public List<S> initialStates(){return List.of(new S(List.of()));}
  public List<ModelCheck.Step<S>> nextSteps(S s){
    if (!s.who().isEmpty()) return List.of();
    List<String> b = new ArrayList<>();
    List<ModelCheck.Step<S>> out = new ArrayList<>();
    b.add("ann"); out.add(new ModelCheck.Step<>("Ann", new S(b)));
    b.set(0, "bob"); out.add(new ModelCheck.Step<>("Bob", new S(b)));
    return out;
  }
  public Map<String,Predicate<S>> rules(){return Map.of("NoAnn", s -> !s.who().contains("ann"));}
  public boolean isFinished(S s){return !s.who().isEmpty();}
}
