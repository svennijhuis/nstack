import java.util.*; import java.util.function.Predicate;
public class Model implements ModelCheck.Spec<Model.S> {
  record S(boolean broke, int grow, int other) {}
  public List<S> initialStates(){return List.of(new S(false,0,0));}
  public List<ModelCheck.Step<S>> nextSteps(S s){
    List<ModelCheck.Step<S>> out=new ArrayList<>();
    if(!s.broke()) out.add(new ModelCheck.Step<>("the bug happens", new S(true,0,s.other())));
    if(s.broke()) out.add(new ModelCheck.Step<>("it grows", new S(true,s.grow()+1,s.other())));
    if(s.other()<1) out.add(new ModelCheck.Step<>("other step", new S(s.broke(),s.grow(),s.other()+1)));
    return out;}
  public Map<String,Predicate<S>> rules(){Map<String,Predicate<S>> m=new LinkedHashMap<>(); m.put("NoBug",s->!s.broke()); m.put("OtherAtMostOne",s->s.other()<=1); return m;}
  public boolean isFinished(S s){return !s.broke() && s.other()==1;}
}
