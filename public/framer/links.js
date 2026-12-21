// The shared Framer button reads this before binding its own tap and keyboard actions.
window.rainaDestination = function (label) {
  switch (label) {
    case "Start for free":
    case "Get started":
    case "Get started free":
    case "Sign in":
    case "Try Raina free":
    case "Try Raina AI":
      return "/chat";
    case "Compare plans":
      return "/pricing";
  }
};
