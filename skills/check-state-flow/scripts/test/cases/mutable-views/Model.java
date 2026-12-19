import java.util.*; import java.util.function.Predicate;
public class Model implements ModelCheck.Spec<Model.S> {
  record S(int n, List<Integer> view, List<Integer> fixed, BitSet bits, Set<String> keys, Map<List<Integer>, Integer> byKey) {}
  public List<S> initialStates(){
    return List.of(new S(0, Collections.unmodifiableList(new ArrayList<>(List.of(1))), Arrays.asList(1, 2), new BitSet(),
        new HashMap<String, Integer>(Map.of("a", 1)).keySet(), Map.of(new ArrayList<>(List.of(1)), 1)));
  }
  public List<ModelCheck.Step<S>> nextSteps(S s){return List.of();}
  public Map<String,Predicate<S>> rules(){return Map.of();}
  public boolean isFinished(S s){return true;}
}
