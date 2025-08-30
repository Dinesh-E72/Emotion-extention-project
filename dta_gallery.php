<?php
// Database configuration
$db_host = 'localhost';  // XAMPP default hostname
$db_name = 'form1';  // Name of your database
$db_user = 'root';       // XAMPP default username
$db_pass = '';           // XAMPP default password (blank)

// Create database connection
try {
    $conn = new PDO("mysql:host=$db_host;dbname=$db_name", $db_user, $db_pass);
    // Set the PDO error mode to exception
    $conn->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    // Set default fetch mode to associative array
    $conn->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
    $connection_status = "Connected successfully";
} catch(PDOException $e) {
    $connection_status = "Connection failed: " . $e->getMessage();
    // In production, you might want to handle this more gracefully
    // die("Connection failed: " . $e->getMessage());
}

// Function to get all technical events
function getTechnicalEvents() {
    global $conn;
    try {
        $stmt = $conn->prepare("SELECT * FROM events WHERE category IN ('conference', 'hackathon', 'workshop', 'seminar') ORDER BY event_date DESC");
        $stmt->execute();
        return $stmt->fetchAll();
    } catch(PDOException $e) {
        return ["error" => "Error fetching events: " . $e->getMessage()];
    }
}

// Function to get events by category
function getEventsByCategory($category) {
    global $conn;
    try {
        $stmt = $conn->prepare("SELECT * FROM events WHERE category = :category ORDER BY event_date DESC");
        $stmt->bindParam(':category', $category);
        $stmt->execute();
        return $stmt->fetchAll();
    } catch(PDOException $e) {
        return ["error" => "Error fetching events: " . $e->getMessage()];
    }
}

// Function to get a single event by ID
function getEventById($id) {
    global $conn;
    try {
        $stmt = $conn->prepare("SELECT * FROM events WHERE id = :id");
        $stmt->bindParam(':id', $id);
        $stmt->execute();
        return $stmt->fetch();
    } catch(PDOException $e) {
        return ["error" => "Error fetching event: " . $e->getMessage()];
    }
}

// Function to add a new event
function addEvent($title, $description, $image, $category, $event_date, $location) {
    global $conn;
    try {
        $stmt = $conn->prepare("INSERT INTO events (title, description, image, category, event_date, location, created_at) 
                               VALUES (:title, :description, :image, :category, :event_date, :location, NOW())");
        
        $stmt->bindParam(':title', $title);
        $stmt->bindParam(':description', $description);
        $stmt->bindParam(':image', $image);
        $stmt->bindParam(':category', $category);
        $stmt->bindParam(':event_date', $event_date);
        $stmt->bindParam(':location', $location);
        
        $stmt->execute();
        return ["success" => true, "id" => $conn->lastInsertId()];
    } catch(PDOException $e) {
        return ["error" => "Error adding event: " . $e->getMessage()];
    }
}

// Function to update an existing event
function updateEvent($id, $title, $description, $image, $category, $event_date, $location) {
    global $conn;
    try {
        $stmt = $conn->prepare("UPDATE events SET 
                               title = :title,
                               description = :description,
                               image = :image,
                               category = :category,
                               event_date = :event_date,
                               location = :location,
                               updated_at = NOW()
                               WHERE id = :id");
        
        $stmt->bindParam(':id', $id);
        $stmt->bindParam(':title', $title);
        $stmt->bindParam(':description', $description);
        $stmt->bindParam(':image', $image);
        $stmt->bindParam(':category', $category);
        $stmt->bindParam(':event_date', $event_date);
        $stmt->bindParam(':location', $location);
        
        $stmt->execute();
        return ["success" => true, "rows_affected" => $stmt->rowCount()];
    } catch(PDOException $e) {
        return ["error" => "Error updating event: " . $e->getMessage()];
    }
}

// Function to delete an event
function deleteEvent($id) {
    global $conn;
    try {
        $stmt = $conn->prepare("DELETE FROM events WHERE id = :id");
        $stmt->bindParam(':id', $id);
        $stmt->execute();
        return ["success" => true, "rows_affected" => $stmt->rowCount()];
    } catch(PDOException $e) {
        return ["error" => "Error deleting event: " . $e->getMessage()];
    }
}
?>