import java.util.*; import java.util.function.Predicate;
public class Model implements ModelCheck.Spec<Model.S> {
  record S(int n, String owner) {}
  public List<S> initialStates(){return List.of(new S(0, "Ann"));}
  public List<ModelCheck.Step<S>> nextSteps(S s){
    if (s.n() >= 3) return List.of();
    return List.of(new ModelCheck.Step<>("go", new S(s.n() + 1, s.n() == 1 ? null : s.owner())));
  }
  public Map<String,Predicate<S>> rules(){return Map.of("OwnerKept", s -> s.owner().length() > 0);}
  public boolean isFinished(S s){return s.n() == 3;}
}
