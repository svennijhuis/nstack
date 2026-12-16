import java.util.*; import java.util.function.Predicate;
public class Model implements ModelCheck.Spec<Model.S> {
  record S(String st) {}
  public List<S> initialStates(){return List.of(new S("open"));}
  public List<ModelCheck.Step<S>> nextSteps(S s){return s.st().equals("open")?List.of(new ModelCheck.Step<>("close",new S("closed"))):List.of();}
  public Map<String,Predicate<S>> rules(){return Map.of();}
  public boolean isFinished(S s){return s.st().equals("closed");}
  public Map<String,Predicate<S>> mustReach(){return Map.of("Closed",s->s.st().equals("closed"),"Reopened",s->s.st().equals("reopened"));}
}
