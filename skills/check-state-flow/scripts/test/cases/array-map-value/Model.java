import java.util.*; import java.util.function.Predicate;
public class Model implements ModelCheck.Spec<Model.S> {
  record S(int n, Map<String, Object> parts) {}
  public List<S> initialStates(){
    Map<String, Object> parts = new LinkedHashMap<>(); parts.put("a", "plain"); parts.put("b", new int[] {1});
    return List.of(new S(0, Collections.unmodifiableMap(new TreeMap<>(parts))));
  }
  public List<ModelCheck.Step<S>> nextSteps(S s){return s.n() < 1 ? List.of(new ModelCheck.Step<>("go", new S(1, s.parts()))) : List.of();}
  public Map<String,Predicate<S>> rules(){return Map.of();}
  public boolean isFinished(S s){return s.n() == 1;}
}
