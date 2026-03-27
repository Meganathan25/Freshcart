<?php
require_once '../../config/db.php';

// Get JSON input
$data = json_decode(file_get_contents("php://input"));

if (!empty($data->email) && !empty($data->password)) {
    $email = htmlspecialchars(strip_tags($data->email));

    try {
        // Find user by email
        $query = "SELECT id, full_name, email, password, role FROM users WHERE email = :email";
        $stmt = $pdo->prepare($query);
        $stmt->bindParam(':email', $email);
        $stmt->execute();

        if ($stmt->rowCount() > 0) {
            $row = $stmt->fetch(PDO::FETCH_ASSOC);
            $password_hash = $row['password'];

            if (password_verify($data->password, $password_hash)) {
                // Successful login
                $token = base64_encode($row['id'] . ':' . $row['email']); // Simple token for demo

                http_response_code(200);
                echo json_encode([
                    "success" => true,
                    "message" => "Login successful.",
                    "data" => [
                        "id" => $row['id'],
                        "fullName" => $row['full_name'],
                        "email" => $row['email'],
                        "role" => $row['role'],
                        "token" => $token
                    ]
                ]);
            } else {
                http_response_code(401);
                echo json_encode(["success" => false, "message" => "Invalid password."]);
            }
        } else {
            http_response_code(401);
            echo json_encode(["success" => false, "message" => "Email not found."]);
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