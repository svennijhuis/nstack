import java.util.*; import java.util.function.Predicate;
// A user rule named like a built-in one.
public class Model implements ModelCheck.Spec<Model.S> {
  record S(int n) {}
  public List<S> initialStates(){return List.of(new S(0));}
  public List<ModelCheck.Step<S>> nextSteps(S s){ return s.n() < 3 ? List.of(new ModelCheck.Step<>("go", new S(s.n()+1))) : List.of(); }
  public Map<String,Predicate<S>> rules(){return Map.of("NoStuckState", s -> s.n() != 2);}
  public boolean isFinished(S s){return s.n()==3;}
}
