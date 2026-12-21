// The shared Framer button reads this before binding its own tap and keyboard actions.
window.rainaDestination = function (label) {
  switch (label) {
    case "Start for free":
    case "Get started":
    case "Get started free":
    case "Sign in":
    case "Try Raina free":
    case "Try Raina AI":
    case "Talk to an engineer":
      return "/chat";
    case "Meet the people":
      return "#values";
    case "Join the team":
      return "/contact";
    case "Compare plans":
      return "/pricing";
  }
};
