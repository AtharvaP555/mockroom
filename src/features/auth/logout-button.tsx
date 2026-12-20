import { logoutAction } from "./actions";

type LogoutButtonProps = {
  className?: string;
};

export default function LogoutButton({ className }: LogoutButtonProps) {
  return (
    <form action={logoutAction}>
      <button type="submit" className={className}>
        Sign out
      </button>
    </form>
  );
}
