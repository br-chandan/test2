**Installing Jenkins**

Below is the **standard installation process** for Jenkins on a **Linux (Ubuntu/Debian)** system, which is the most common environment for Jenkins servers. Other platform instructions follow afterward.

---

### **1. Prerequisites**

Before installing Jenkins, ensure:

- Java (JDK 11 or JDK 17 or JDK 21) is installed.  
    Jenkins runs on Java, so this is mandatory.
    

**Check Java:**

```bash
java -version
```

If Java is not installed:

```bash
sudo apt update
sudo apt install openjdk-17-jdk -y
```

---

### **2. Add Jenkins Repository and Key**

Add the official Jenkins package repository and import its GPG key.

```bash
curl -fsSL https://pkg.jenkins.io/debian-stable/jenkins.io-2023.key | sudo tee \
  /usr/share/keyrings/jenkins-keyring.asc > /dev/null
```

Then add the Jenkins repository to your system’s sources list:

```bash
echo deb [signed-by=/usr/share/keyrings/jenkins-keyring.asc] \
  https://pkg.jenkins.io/debian-stable binary/ | sudo tee \
  /etc/apt/sources.list.d/jenkins.list > /dev/null
```

---

### **3. Install Jenkins**

Update your package index and install Jenkins:

```bash
sudo apt update
sudo apt install jenkins -y
```

---

### **4. Start and Enable Jenkins Service**

Start Jenkins and enable it to start automatically on boot:

```bash
sudo systemctl start jenkins
sudo systemctl enable jenkins
```

Check status:

```bash
sudo systemctl status jenkins
```

---

### **5. Open Browser 

Jenkins runs on **port 8080** by default. Allow access to it:

```bash
sudo ufw allow 8080
sudo ufw reload
```

---

### **6. Access Jenkins Web Interface**

Open a browser and go to:

```
http://your_server_ip_or_hostname:8080
```

Example (local system):

```
http://localhost:8080
```

---

### **7. Unlock Jenkins**

You’ll be prompted for an **initial admin password**.

Retrieve it with:

```bash
sudo cat /var/lib/jenkins/secrets/initialAdminPassword
```

Copy and paste this password into the web page to unlock Jenkins.

---

### **8. Install Suggested Plugins**

After unlocking:

- Choose **“Install suggested plugins”**.
    
- Create your **admin user**.
    
- Confirm the Jenkins URL (default is fine).
    

---

### **9. Jenkins is Ready**

Once setup completes, you’ll see the Jenkins dashboard.  
You can now create **freestyle projects** or **pipeline jobs** for automation.

---

### **Optional: Install on Other Systems**

**Windows:**

1. Download Jenkins `.msi` installer from [https://www.jenkins.io/download](https://www.jenkins.io/download).
    
2. Run installer → Follow prompts → Jenkins runs as a Windows service.
    
3. Access via `http://localhost:8080`.
    

**macOS:**

```bash
brew install jenkins-lts
brew services start jenkins-lts
```

Access via `http://localhost:8080`.

---

### **In Summary**

|Step|Command / Action|Purpose|
|---|---|---|
|1|Install Java|Required runtime|
|2|Add Jenkins key & repo|Secure installation|
|3|Install Jenkins|Install core package|
|4|Start service|Run Jenkins|
|5|Allow port 8080|Browser access|
|6|Open browser|Access dashboard|
|7|Enter admin password|Unlock setup|
|8|Install plugins|Configure Jenkins|
|9|Dashboard ready|Start CI/CD automation|

---

# Stopping Jenkins Service
	
The method depends on your operating system. Below are the standard commands for each environment.

---

### **1. On Linux (systemd-based systems like Ubuntu/Debian)**

Use the `systemctl` command:

**Stop Jenkins:**

```bash
sudo systemctl stop jenkins
```

**Verify status:**

```bash
sudo systemctl status jenkins
```

The output should show:

```
Active: inactive (dead)
```

**Optional Commands:**

- Disable Jenkins from starting on boot:
    
    ```bash
    sudo systemctl disable jenkins
    ```
    
- Restart Jenkins:
    
    ```bash
    sudo systemctl restart jenkins
    ```
    
---

**Summary Table**

|OS|Command to Stop|Command to Check Status|
|---|---|---|
|Linux|`sudo systemctl stop jenkins`|`sudo systemctl status jenkins`|
|Windows|`net stop jenkins`|`sc query jenkins`|
|macOS|`brew services stop jenkins-lts`|`brew services list`|

---
