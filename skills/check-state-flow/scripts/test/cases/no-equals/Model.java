import java.util.*; import java.util.function.Predicate;
public class Model implements ModelCheck.Spec<Model.S> {
  static final class Box { final int v; Box(int v){this.v=v;} public String toString(){return "Box" + v;} }
  record S(int n, Box b) {}
  public List<S> initialStates(){return List.of(new S(0, null));}
  public List<ModelCheck.Step<S>> nextSteps(S s){return s.n() < 2 ? List.of(new ModelCheck.Step<>("inc", new S(s.n() + 1, new Box(1)))) : List.of();}
  public Map<String,Predicate<S>> rules(){return Map.of();}
  public boolean isFinished(S s){return s.n() == 2;}
}
