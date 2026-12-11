/**
 * EBNF grammar:
 * 
 * CONDITIONAL_EXPR := OR_EXPR | OR_EXPR implies OR_EXPR
 * OR_EXPR := AND_EXPR | AND_EXPR or AND_EXPR
 * AND_EXPR := EXPR | EXPR and EXPR
 * EXPR := atom | not EXPR | (CONDITIONAL_EXPR)
 * 
 * Tokens:
 * 
 * implies := "\Rightarrow"
 * or := "\lor"
 * and := "\land"
 * not := "\lnot"
 * atom := /[A-Za-z]{1}/ | "\bot"
 */


var TOKENS = {
    left_paren : "(",
    right_paren : ")",
    and : "\\land",
    or : "\\lor",
    not : "\\lnot",
    implies : "\\Rightarrow",
    bottom : "\\bot",
    letter : /[A-Za-z]/
}


/**
 * Static class to parse AST
 */
AST = function() {}

AST.parse = function (formula) {

    var result = {
        errors : {
            global_error : "",
            token_error : ""
        },
        message : "",
        AST : undefined
    }

    var lexer = new Lexer(formula);

    if ( !lexer.run() ) {

        result.errors.global_error = "Lexer error";

        result.errors.token_error = lexer.error;

        return result;

    }

    var parser = new Parser(lexer.token_list);

    if ( !parser.run() ) {

        result.errors = parser.errors;

        return result;

    }

    result.message = parser.message;

    result.AST = parser.AST;

    return result;

}

AST.stringify = function(my_AST) { 

    var formula = AST.stringify_aux(my_AST);

    formula = formula.replace(/^\(/, "");
    formula = formula.replace(/\)$/, "");

    return formula;

}

AST.stringify_aux = function(my_AST) {

    if ( Object.keys(my_AST).length < 1 ) {

        return undefined;

    }

    var return_string = "";

    var gate = Object.keys(my_AST)[0];

    if ( gate == "atom" ) {

        return my_AST.atom;

    }

    if ( gate == TOKENS.not ) {

        return_string += " " + gate + " ";

        return_string += AST.stringify_aux(my_AST[gate].left);

        return return_string;

    }

    return_string += "(";

    return_string += AST.stringify_aux(my_AST[gate].left);

    return_string += " " + gate + " ";

    return_string += AST.stringify_aux(my_AST[gate].right);

    return_string += ")";

    return return_string;

}


/**
 * Constructor
 */
Parser = function (token_list) {

    this.reset_token_list(token_list);

    this.errors = {
        global_error : "",
        token_error : ""
    }

    this.message = "";

    this.AST = undefined;

    return this;

}

Parser.prototype.reset_token_list = function(token_list) {

    this.token_list = token_list;

    this.cur_idx = 0;

    this.token = "";

}

/**
 * Main function
 * 
 * @returns the Abstract Syntax Tree of the expression if it is a well-formed formula, undefined otherwise
 */
Parser.prototype.run = function () {

    this.AST = this.compute_ast();

    this.print();

    if ( !this.finished() ) {

        this.errors.global_error = "End of expression not reached";

        return false;

    }

    return !!this.AST; // false if this.AST is undefined, true otherwise

}

Parser.prototype.compute_ast = function() {

    if ( !this.next() ) {
        return false;
    }

    return this.conditional_expression();

}

Parser.prototype.print = function() {

    console.log(this.token_list.join(" "));

    console.log(JSON.stringify(this.AST));

}

Parser.prototype.finished = function() {

    return (
        this.cur_idx >= this.token_list.length 
        && this.token != TOKENS.right_paren // possible last token
    );

}

Parser.prototype.next = function() {

    if ( this.finished() ) {

        this.message = "Reached end of expression";

        return false;

    }

    this.token = this.token_list[this.cur_idx];

    this.cur_idx += 1;

    return true;

}

Parser.prototype.accept = function(symbol) {

    if (this.expect(symbol)) {

        return this.next();

    }

    return false;

}

Parser.prototype.expect = function(symbol) {

    if (this.token == symbol) {

        this.errors.token_error = "";

        return true;

    }

    this.errors.token_error = "Unexpected token: " + this.token;

    return false;

}

Parser.prototype.get_function_by_token = function(token) {

    var funct = undefined;

    if (token == TOKENS.implies) {
        return this.or_expression();
    }

    if (token == TOKENS.or) {
        return this.and_expression();
    }
    
    if (token == TOKENS.and) {
        return this.expression();
    }

    if (token == TOKENS.not) {
        return this.expression();
    }

    return funct;

}

Parser.prototype.parse_binary_expression = function(token) {

    var left = this.get_function_by_token(token);

    if ( !left ) {
        return undefined;
    }

    var right = undefined;

    while ( this.accept(token) ) {

        right = this.get_function_by_token(token);

        if ( !right ) {

            this.errors.global_error = "Invalid " + token + " expression";

            return undefined;

        }

        this.errors.token_error = "";

        var tree = {};

        tree[token] = {
            left : left,
            right : right
        }

        left = structuredClone(tree);

    }

    return left;

}

Parser.prototype.parse_unary_expression = function(token) {

    if ( !this.accept(token) ) {
        return undefined;
    }

    var left = this.get_function_by_token(token);

    if ( !left ) {

        this.errors.global_error = "Invalid " + token + " expression";

        return undefined;

    }

    var tree = {};

    tree[token] = {
        left : left
    }

    return tree;

}

Parser.prototype.conditional_expression = function() {

    return this.parse_binary_expression(TOKENS.implies);

}

Parser.prototype.or_expression = function() {

    return this.parse_binary_expression(TOKENS.or);

}

Parser.prototype.and_expression = function() {

    return this.parse_binary_expression(TOKENS.and);

}

Parser.prototype.not_expression = function() {

    return this.parse_unary_expression(TOKENS.not);

}

Parser.prototype.accept_atom = function() {

    return (
        this.token == TOKENS.bottom
        || (this.token.length == 1 && TOKENS.letter.test(this.token))
    );

}

Parser.prototype.atom = function() {

    if ( !this.accept_atom() ) {
        return undefined;
    }

    var tree = {
        atom : this.token
    };

    this.next();

    return tree;

}

Parser.prototype.parenthesized_expression = function() {

    if ( !this.accept(TOKENS.left_paren) ) {
        return undefined;
    }

    var tree = this.conditional_expression();

    if ( !tree ) {
        return undefined;
    }

    if ( !this.accept(TOKENS.right_paren) ) {

        this.errors.global_error = "Expected )";

        return undefined;

    }

    return tree;

}

Parser.prototype.expression = function() {

    var atom = this.atom();

    if ( !!atom ) {
        return atom;
    }

    var not = this.not_expression();

    if ( !!not ) {
        return not;
    }

    var par_expr = this.parenthesized_expression();

    if ( !!par_expr ) {
        return par_expr;
    }

    this.errors.global_error = "Invalid expression";

    return undefined;

}

/**
 * Constructor
 */
Lexer = function(input_string, separator=" ") {

    this.separator = separator;

    input_string = this.clean_string(input_string);

    this.token_list = input_string.split(this.separator);

    this.error = "";

    return this;

}

Lexer.prototype.clean_string = function(input_string) {

    input_string = input_string.trim();

    input_string = input_string.replaceAll("(", " ( ");
    input_string = input_string.replaceAll(")", " ) ");
    
    input_string = input_string.replace(/\s+/g, this.separator);

    input_string = input_string.trim();

    return input_string;

}

/**
 * Main function
 * 
 * @returns true if succeeded in tokenizing an input string, using propositional syntax
 */
Lexer.prototype.run = function() {

    for ( let token of this.token_list ) {

        if ( ! this.valid_token(token) ) {

            this.error = "Invalid token: " + token;

            return false;

        }

    }

    return true;
}

Lexer.prototype.valid_token = function(token) {

    return (
        token == TOKENS.left_paren
        || token == TOKENS.right_paren
        || token == TOKENS.and
        || token == TOKENS.or
        || token == TOKENS.not
        || token == TOKENS.implies
        || this.valid_atom(token)
    );

}

Lexer.prototype.valid_atom = function(token) {
    return (
        token == TOKENS.bottom
        || (token.length == 1 && TOKENS.letter.test(token))
    );
}

