import { request } from "./api";
export function connect(url: string, settings: object) {
  return request(url, "connect", settings);
}
