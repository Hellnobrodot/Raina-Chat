import { authenticated } from "../login/actions";
import { redirect } from "next/navigation";
import Workspace from "./Workspace";
export default async function Chat() {
  if (!(await authenticated())) redirect("/login");
  return <Workspace />;
}
