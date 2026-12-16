import java.util.*; import java.util.function.Predicate;
public class Model implements ModelCheck.Spec<Model.S> {
  record S(int version, int saves, int aliceRead, int bobRead, int alice, int bob) {}
  public List<S> initialStates(){return List.of(new S(0,0,-1,-1,0,0));}
  public List<ModelCheck.Step<S>> nextSteps(S s){
    List<ModelCheck.Step<S>> out=new ArrayList<>();
    if(s.alice()==0) out.add(new ModelCheck.Step<>("Alice opens", new S(s.version(),s.saves(),s.version(),s.bobRead(),1,s.bob())));
    if(s.alice()==1) out.add(new ModelCheck.Step<>("Alice saves", s.aliceRead()==s.version() ? new S(s.version()+1,s.saves()+1,s.aliceRead(),s.bobRead(),2,s.bob()) : new S(s.version(),s.saves(),s.aliceRead(),s.bobRead(),2,s.bob())));
    if(s.bob()==0) out.add(new ModelCheck.Step<>("Bob opens", new S(s.version(),s.saves(),s.aliceRead(),s.version(),s.alice(),1)));
    if(s.bob()==1) out.add(new ModelCheck.Step<>("Bob saves", s.bobRead()==s.version() ? new S(s.version()+1,s.saves()+1,s.aliceRead(),s.bobRead(),s.alice(),2) : new S(s.version(),s.saves(),s.aliceRead(),s.bobRead(),s.alice(),2)));
    return out;}
  public Map<String,Predicate<S>> rules(){return Map.of("NoLostUpdate", s -> s.version()==s.saves());}
  public boolean isFinished(S s){return s.alice()==2 && s.bob()==2;}
}
