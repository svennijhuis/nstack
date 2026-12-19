import java.util.*; import java.util.function.Predicate;
public class Model implements ModelCheck.Spec<Model.State> {
  enum Status { PAYING, PAID }
  record State(Status status, int clientA, int clientB, List<Integer> log) {}
  public List<State> initialStates(){return List.of(new State(Status.PAYING, 0, 0, List.of()));}
  public List<ModelCheck.Step<State>> nextSteps(State s){
    List<ModelCheck.Step<State>> steps = new ArrayList<>();
    List<Integer> longer = new ArrayList<>(s.log()); longer.add(s.log().size() % 3);
    steps.add(new ModelCheck.Step<>("the bank call times out", new State(s.status(), (s.clientA() + 1) % 4, s.clientB(), List.copyOf(longer))));
    steps.add(new ModelCheck.Step<>("Bob retries", new State(s.status(), s.clientA(), (s.clientB() + 1) % 4, s.log())));
    steps.add(new ModelCheck.Step<>("the bank says paid", new State(Status.PAID, s.clientA(), s.clientB(), s.log())));
    return steps;
  }
  public Map<String,Predicate<State>> rules(){return Map.of();}
  public boolean isFinished(State s){return s.status() == Status.PAID;}
}
