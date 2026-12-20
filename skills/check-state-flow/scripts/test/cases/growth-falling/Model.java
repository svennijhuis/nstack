import java.util.*; import java.math.*; import java.util.function.Predicate;
public class Model implements ModelCheck.Spec<Model.S> {
  record S(int x, int y, int balance){ S withX(int v){return new S(v,y,balance);} S withY(int v){return new S(x,v,balance);} }
  public List<S> initialStates(){return List.of(new S(0,0,0));}
  public List<ModelCheck.Step<S>> nextSteps(S s){
    List<ModelCheck.Step<S>> out = new ArrayList<>();
    out.add(new ModelCheck.Step<>("x", s.withX((s.x()+1)%30)));
    out.add(new ModelCheck.Step<>("y", s.withY((s.y()+1)%30)));
    out.add(new ModelCheck.Step<>("grow", new S(s.x(), s.y(), s.balance()-1)));
    return out;
  }
  public Map<String,Predicate<S>> rules(){return Map.of("Ok", s -> true);}
  public boolean isFinished(S s){return true;}
}
