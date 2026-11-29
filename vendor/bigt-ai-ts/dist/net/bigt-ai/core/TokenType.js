export var TokenType;
(function (TokenType) {
    TokenType[TokenType["token"] = 0] = "token";
    TokenType[TokenType["market"] = 1] = "market";
    TokenType[TokenType["subtangle"] = 2] = "subtangle";
    TokenType[TokenType["domainname"] = 3] = "domainname";
    TokenType[TokenType["currency"] = 4] = "currency";
    TokenType[TokenType["contract"] = 5] = "contract";
    TokenType[TokenType["identity"] = 6] = "identity";
    TokenType[TokenType["certificate"] = 7] = "certificate";
    TokenType[TokenType["prescription"] = 8] = "prescription";
    TokenType[TokenType["web"] = 9] = "web";
})(TokenType || (TokenType = {}));
