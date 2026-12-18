import java.util.*; import java.util.function.Predicate;
// A map whose one key stays small while its value grows without end.
public class Model implements ModelCheck.Spec<Model.S> {
  record S(int x, int y, Map<Integer,Integer> balance){ S withX(int v){return new S(v,y,balance);} S withY(int v){return new S(x,v,balance);} }
  public List<S> initialStates(){return List.of(new S(0,0,Map.of(1, 1_000_000)));}
  public List<ModelCheck.Step<S>> nextSteps(S s){
    List<ModelCheck.Step<S>> out = new ArrayList<>();
    out.add(new ModelCheck.Step<>("x", s.withX((s.x()+1)%30)));
    out.add(new ModelCheck.Step<>("y", s.withY((s.y()+1)%30)));
    out.add(new ModelCheck.Step<>("pay", new S(s.x(), s.y(), Map.of(1, s.balance().get(1)+1))));
    return out;
  }
  public Map<String,Predicate<S>> rules(){return Map.of("Ok", s -> true);}
  public boolean isFinished(S s){return true;}
}
