import React from "react";
import { Card } from "./components/ui";
const Message: React.FC = () => <div>
  <h1 className="page-title">Messages</h1>
  <Card title="Coming soon"><p className="demo-banner">
    Messaging is not implemented. No messages are delivered or stored.
    It will require secure server authentication and approved data handling.
  </p></Card>
</div>;
export default Message;
