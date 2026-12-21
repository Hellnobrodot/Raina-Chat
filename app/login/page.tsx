import Form from "./Form";

// A session cookie update re-renders this page. Let the form finish the smile
// before it navigates to the protected workspace.
export default function Login() {
  return <Form />;
}
