<?php
require_once '../../config/db.php';

// Get JSON input
$data = json_decode(file_get_contents("php://input"));

if (
    !empty($data->fullName) &&
    !empty($data->email) &&
    !empty($data->password)
) {
    $full_name = htmlspecialchars(strip_tags($data->fullName));
    $email = htmlspecialchars(strip_tags($data->email));
    $password = password_hash($data->password, PASSWORD_BCRYPT);

    try {
        // Check if email exists
        $check_query = "SELECT id FROM users WHERE email = :email";
        $check_stmt = $pdo->prepare($check_query);
        $check_stmt->bindParam(':email', $email);
        $check_stmt->execute();

        if ($check_stmt->rowCount() > 0) {
            http_response_code(400);
            echo json_encode(["success" => false, "message" => "Email already exists."]);
        } else {
            // Insert user
            $query = "INSERT INTO users (full_name, email, password) VALUES (:full_name, :email, :password)";
            $stmt = $pdo->prepare($query);

            $stmt->bindParam(':full_name', $full_name);
            $stmt->bindParam(':email', $email);
            $stmt->bindParam(':password', $password);

            if ($stmt->execute()) {
                http_response_code(201);
                echo json_encode(["success" => true, "message" => "User registered successfully."]);
            } else {
                http_response_code(503);
                echo json_encode(["success" => false, "message" => "Unable to register user."]);
            }
        }
    } catch (PDOException $e) {
        http_response_code(500);
        echo json_encode(["success" => false, "message" => "Database error: " . $e->getMessage()]);
    }
} else {
    http_response_code(400);
    echo json_encode(["success" => false, "message" => "Incomplete data."]);
}
?>