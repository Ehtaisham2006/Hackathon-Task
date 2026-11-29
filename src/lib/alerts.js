import Swal from "sweetalert2";

export function showSuccessAlert(title, text = "") {
  return Swal.fire({
    icon: "success",
    title,
    text,
    confirmButtonColor: "#1B4332",
    background: "#FFFDF9",
    color: "#11221A",
  });
}

export function showErrorAlert(title, text = "") {
  return Swal.fire({
    icon: "error",
    title,
    text,
    confirmButtonColor: "#9B1C1C",
    background: "#FFFDF9",
    color: "#11221A",
  });
}