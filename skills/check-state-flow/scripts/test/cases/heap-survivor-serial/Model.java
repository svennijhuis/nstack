import java.util.*; import java.util.function.Predicate;
// An unbounded retry counter (a model needing a cap), and at every count a crash leaves the record inconsistent.
public class Model implements ModelCheck.Spec<Model.S> {
  record S(int attempts, boolean inconsistent) {}
  public List<S> initialStates(){return List.of(new S(0,false));}
  public List<ModelCheck.Step<S>> nextSteps(S s){
    if (s.inconsistent()) return List.of();
    return List.of(new ModelCheck.Step<>("retry", new S(s.attempts()+1,false)), new ModelCheck.Step<>("crash between writes", new S(s.attempts(), true)));
  }
  public Map<String,Predicate<S>> rules(){return Map.of("Consistent", s -> !s.inconsistent());}
  public boolean isFinished(S s){return s.inconsistent();}
}
