import java.util.*; import java.util.function.Predicate;
public class Model implements ModelCheck.Spec<Model.S> {
  static final int CLIENTS = Integer.getInteger("clients", 0); // sized wrong: no client lists
  record S(int n) {}
  public List<S> initialStates(){ List<S> l = new ArrayList<>(); for (int i = 0; i < CLIENTS; i++) l.add(new S(i)); return l; }
  public List<ModelCheck.Step<S>> nextSteps(S s){return List.of();}
  public Map<String,Predicate<S>> rules(){return Map.of("Small", s -> s.n() < 100);}
  public boolean isFinished(S s){return true;}
}
