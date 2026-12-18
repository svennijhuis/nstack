import java.util.*; import java.util.function.Predicate;
// An event history kept as a chain of records that grows one link per step.
public class Model implements ModelCheck.Spec<Model.S> {
  record Link(int event, Link before) {}
  record S(int x, Link history) {}
  public List<S> initialStates(){return List.of(new S(0, null));}
  public List<ModelCheck.Step<S>> nextSteps(S s){
    return List.of(new ModelCheck.Step<>("x", new S((s.x()+1)%300, s.history())),
        new ModelCheck.Step<>("event", new S(s.x(), new Link(1, s.history()))));
  }
  public Map<String,Predicate<S>> rules(){return Map.of("Ok", s -> true);}
  public boolean isFinished(S s){return true;}
}
