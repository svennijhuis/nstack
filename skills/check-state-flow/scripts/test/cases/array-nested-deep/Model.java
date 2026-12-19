import java.util.*; import java.util.function.Predicate;
// A history kept as a chain of records 70 deep, with an array at the bottom.
public class Model implements ModelCheck.Spec<Model.S> {
  record Link(Object before) {}
  record S(Link history) {}
  public List<S> initialStates(){
    Object chain = new int[]{1};
    for (int i = 0; i < 70; i++) chain = new Link(chain);
    return List.of(new S((Link) chain));}
  public List<ModelCheck.Step<S>> nextSteps(S s){return List.of();}
  public Map<String,Predicate<S>> rules(){return Map.of("Ok", s -> true);}
  public boolean isFinished(S s){return true;}
}
