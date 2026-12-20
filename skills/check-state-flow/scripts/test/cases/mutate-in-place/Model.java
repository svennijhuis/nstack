import java.util.*; import java.util.function.Predicate;
public class Model implements ModelCheck.Spec<Model.State> {
  record State(List<String> log) {}
  public List<State> initialStates(){return List.of(new State(new ArrayList<>()));}
  public List<ModelCheck.Step<State>> nextSteps(State s){
    if (s.log().size() >= 2) return List.of();
    s.log().add("paid");
    return List.of(new ModelCheck.Step<>("pay", new State(s.log())));
  }
  public Map<String,Predicate<State>> rules(){return Map.of();}
  public boolean isFinished(State s){return s.log().size() >= 2;}
}
