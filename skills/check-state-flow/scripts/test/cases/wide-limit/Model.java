import java.util.*; import java.util.function.Predicate;
public class Model implements ModelCheck.Spec<List<Integer>> {
  public List<List<Integer>> initialStates(){return List.of(List.of(0, 0, 0, 0, 0, 0));}
  public List<ModelCheck.Step<List<Integer>>> nextSteps(List<Integer> s){
    List<ModelCheck.Step<List<Integer>>> steps = new ArrayList<>();
    for (int i = 0; i < s.size(); i++) {
      if (s.get(i) < 9) { List<Integer> next = new ArrayList<>(s); next.set(i, s.get(i) + 1); steps.add(new ModelCheck.Step<>("client " + i + " acts", List.copyOf(next))); }
    }
    return steps;
  }
  public Map<String,Predicate<List<Integer>>> rules(){return Map.of();}
  public boolean isFinished(List<Integer> s){return s.stream().allMatch(v -> v == 9);}
}
