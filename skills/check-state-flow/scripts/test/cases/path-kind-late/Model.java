import java.util.*; import java.util.function.Predicate;
// A crash is allowed at every count; only from count 300 on does it pass a box no earlier path passes.
public class Model implements ModelCheck.Spec<Model.S> {
  record S(int attempts, boolean inconsistent) {}
  public List<S> initialStates(){return List.of(new S(0,false));}
  public List<ModelCheck.Step<S>> nextSteps(S s){
    if (s.inconsistent() || s.attempts() >= 400) return List.of();
    return List.of(new ModelCheck.Step<>("retry", new S(s.attempts()+1,false)), new ModelCheck.Step<>("crash between writes", new S(s.attempts(), true)));
  }
  public Map<String,Predicate<S>> rules(){return Map.of("Consistent", s -> !s.inconsistent());}
  public boolean isFinished(S s){return true;}
  public String chartLabel(S s){return s.attempts() >= 300 ? "escalated" : "retrying";}
}
