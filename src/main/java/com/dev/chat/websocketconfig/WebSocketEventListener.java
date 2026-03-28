package com.dev.chat.websocketconfig;


import com.dev.chat.chat.ChatMessage;
import com.dev.chat.chat.MessageType;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.annotation.Configuration;
import org.springframework.messaging.simp.SimpMessageSendingOperations;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.web.socket.messaging.SessionDisconnectEvent;

@Configuration
@RequiredArgsConstructor
@Slf4j
public class WebSocketEventListener {

    private final SimpMessageSendingOperations msgTemplate;

    public void handelWebSocketDisconnectListener(SessionDisconnectEvent event){
        StompHeaderAccessor headerAccessor = StompHeaderAccessor.wrap(event.getMessage());
        String username = (String) headerAccessor.getSessionAttributes().get("username");
        if(username != null){ 
            var chatMsg  = ChatMessage.builder()
                    .type(MessageType.LEAVE)
                    .sender(username)
                    .build();

                msgTemplate.convertAndSend("/topic/public", chatMsg);
        }
    }
}
