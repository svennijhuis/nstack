import java.util.*; import java.util.function.Predicate;
public class Model implements ModelCheck.Spec<String> {
  static final int CHAIN = 15;
  public List<String> initialStates(){return List.of("Start");}
  public List<ModelCheck.Step<String>> nextSteps(String s){
    List<ModelCheck.Step<String>> steps = new ArrayList<>();
    switch (s) {
      case "Start" -> { steps.add(new ModelCheck.Step<>("break early", "Early break")); steps.add(new ModelCheck.Step<>("long on", "Long 1"));
                        for (int i = 0; i < 45; i++) steps.add(new ModelCheck.Step<>("wander " + i, "Noise " + i)); }
      case "Early break" -> { steps.add(new ModelCheck.Step<>("cross", "Bridge")); for (int i = 0; i < 20; i++) steps.add(new ModelCheck.Step<>("spill " + i, "Spill " + i)); }
      case "Bridge" -> steps.add(new ModelCheck.Step<>("join", "Shared"));
      case "Long 1" -> steps.add(new ModelCheck.Step<>("long on", "Long 2"));
      case "Long 2" -> steps.add(new ModelCheck.Step<>("long on", "Long 3"));
      case "Long 3" -> steps.add(new ModelCheck.Step<>("long on", "Shared"));
      case "Shared" -> { steps.add(new ModelCheck.Step<>("fail old", "Old bug")); steps.add(new ModelCheck.Step<>("fail late", "Late bug")); }
      default -> { }
    }
    return steps;
  }
  public Map<String,Predicate<String>> rules(){return Map.of("NoEarly", s -> !s.equals("Early break"), "NoOld", s -> !s.equals("Old bug"), "NoLate", s -> !s.equals("Late bug"));}
  public boolean isFinished(String s){return true;}
  public String chartLabel(String s){return s;}
}
