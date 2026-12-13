## Build Your Own Python-Powered CLI Ticketing Platform

Event ticketing has come a long way from paper stubs and phone reservations. With the rise of digital platforms, users expect instant booking, real‑time availability, and seamless payment flows. **BookMyShow**, a leading ticketing portal, sets a high bar. In this blog, we'll walk through building a lightweight, menu‑driven application inspired by BookMyShow, powered by Python and MySQL.

## Key Features

1. **Multi‑Category Shows**: Movies, comedy gigs, adventure events, and music festivals—all managed under one roof.
2. **Dynamic Language & Time Slots**: Each show supports multiple languages and screening times stored in JSON‑formatted columns.
3. **User Accounts**: Sign‑up, sign‑in, profile management, and secure password updates.
4. **Booking Flow**: Choose a show, select language and time, specify ticket count, and confirm bookings.
5. **Trending Dashboard**: Quickly surface trending events to keep users engaged.

## Under the Hood

### Database Schema (MySQL)

```sql
CREATE TABLE shows (
  show_id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  type ENUM('movie','comedy','adventure','music'),
  languages JSON,
  time_slots JSON,
  is_trending BOOLEAN DEFAULT FALSE
);

CREATE TABLE users (
  user_id INT PRIMARY KEY,
  username VARCHAR(50),
  email VARCHAR(100),
  pass_word VARCHAR(100),
  city VARCHAR(50)
);

CREATE TABLE bookings (
  booking_id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT,
  show_id INT,
  num_tickets INT,
  booking_time DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(user_id),
  FOREIGN KEY (show_id) REFERENCES shows(show_id)
);
```

### Core Python Modules

- `mysql-connector-python`: Seamless DB operations
- `pandas`: Tabular display of shows and bookings in CLI
- `json`: Parse and store `languages` & `time_slots` arrays

```python
import mysql.connector, json

conn = mysql.connector.connect(...)
cursor = conn.cursor()

# Fetch shows
def display_shows():
    cursor.execute('SELECT show_id, title, languages, time_slots FROM shows')
    for sid, title, langs, slots in cursor.fetchall():
        print(f"{sid}: {title}")
        print(" Languages:", ', '.join(json.loads(langs)))
        print(" Time Slots:", ', '.join(json.loads(slots)))

# Booking flow
def book_show(user_id):
    sid = int(input("Enter Show ID: "))
    # ... choose language, time, tickets
    cursor.execute(
      'INSERT INTO bookings (user_id, show_id, num_tickets) VALUES (%s,%s,%s)',
      (user_id, sid, ticket_count)
    )
    conn.commit()
    print("Booking confirmed!")
```

### Menu‑Driven CLI

```python
while True:
  print("1. View Shows  2. Book Show  3. My Bookings  4. Account  5. Trending  6. Exit")
  choice = input()
  if choice=='2': book_show(current_user)
  elif choice=='6': break
  # ... other options
```

## Conclusion

This minimalistic BookMyShow clone demonstrates how Python and MySQL can power a robust ticket‑booking system. By leveraging JSON columns, we handled complex data like multi‑language and dynamic time slots within a single table. From here, you can expand to a full web or mobile interface, implement payment gateways, and deploy to the cloud. The possibilities are endless—happy coding!
