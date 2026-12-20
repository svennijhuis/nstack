import java.util.*; import java.util.function.Predicate;
public class Model implements ModelCheck.Spec<Model.S> {
  record S(int n) {}
  public List<S> initialStates(){return List.of(new S(0));}
  public List<ModelCheck.Step<S>> nextSteps(S s){
    if (s.n() == 2) return null;
    return List.of(new ModelCheck.Step<>("go", new S(s.n()+1)));
  }
  public Map<String,Predicate<S>> rules(){return Map.of();}
  public boolean isFinished(S s){return false;}
}
