import java.util.*; import java.util.function.Predicate;
public class Model implements ModelCheck.Spec<Model.S> {
  record S(String alice, String bob) {}
  public List<S> initialStates(){return List.of(new S("idle","idle"));}
  public List<ModelCheck.Step<S>> nextSteps(S s){
    List<ModelCheck.Step<S>> out=new ArrayList<>();
    if(s.alice().equals("idle")) out.add(new ModelCheck.Step<>("Alice opens", new S("editing",s.bob())));
    if(s.alice().equals("editing")) out.add(new ModelCheck.Step<>("Alice saves", new S("saved",s.bob())));
    if(s.bob().equals("idle") && s.alice().equals("editing")) out.add(new ModelCheck.Step<>("Bob joins", new S(s.alice(),"helping")));
    if(s.bob().equals("helping")) out.add(new ModelCheck.Step<>("Bob leaves", new S(s.alice(),"gone")));
    return out;}
  public Map<String,Predicate<S>> rules(){return Map.of();}
  public boolean isFinished(S s){return s.alice().equals("saved") && !s.bob().equals("helping");}
  public Map<String,String> chartRegions(S s){Map<String,String> m=new LinkedHashMap<>(); m.put("Alice",s.alice()); m.put("Bob",s.bob()); return m;}
}
