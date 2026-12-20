import java.util.*; import java.util.function.Predicate;
public class Model implements ModelCheck.Spec<Model.State> {
  record State(String name, List<Integer> rows) {}
  private final List<Integer> builder = new ArrayList<>();
  public List<State> initialStates(){return List.of(new State("start", List.of()));}
  public List<ModelCheck.Step<State>> nextSteps(State s){
    return switch (s.name()) {
      case "start" -> List.of(new ModelCheck.Step<>("Ann saves", new State("ann", builder)),
                              new ModelCheck.Step<>("Bob saves", new State("bob", List.of())));
      case "bob" -> { builder.add(1); yield List.of(); }
      default -> List.of();
    };
  }
  public Map<String,Predicate<State>> rules(){return Map.of("AnnEmpty", s -> s.rows().isEmpty());}
  public boolean isFinished(State s){return !s.name().equals("start");}
}
