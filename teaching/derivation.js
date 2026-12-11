Derivation = function (AST) {

    var root = new Node("0", AST);

    this.tree = new Tree(root);

    this.error = "";

}


Derivation.prototype.get_rule_by_name = function(rule_name, formula) {

    var side = "";

    if (rule_name.endsWith("left") || rule_name.endsWith("right")) {

        var rule_name_splitted = rule_name.split("_");

        side = rule_name_splitted[rule_name_splitted.length - 1];

    }

    if (rule_name.startsWith("and_elimination")) {

        return new AND_Elimination(formula, side);

    }

    if (rule_name == "and_introduction") {

        return new AND_Introduction(formula);

    }

    if (rule_name.startsWith("or_introduction")) {

        return new OR_Introduction(formula, side);

    }

    if (rule_name == "modus_ponens") {

        return new Modus_Ponens(formula);

    }

    if (rule_name == "bottom_elimination") {

        return new BOT_Elimination(formula);

    }

    if (rule_name == "not_elimination") {

        return new NOT_Elimination(formula);

    }

    if (rule_name == "or_elimination") {

        return new OR_Elimination(formula);

    }

    if (rule_name == "conditional_introduction") {

        return new Conditional_Introduction(formula);

    }

    if (rule_name == "not_introduction") {

        return new NOT_Introduction(formula);

    }

    if (rule_name == "reductio_ad_absurdum") {

        return new RAA(formula);

    }

    this.error = "Invalid rule name";

    return undefined;

}

Derivation.prototype.apply_rule_aux = function(rule_name, parent_node) {

    var result = {
        premises : undefined,
        conclusion : parent_node,
        error : ""
    }

    var formula = parent_node.load_content();

    var rule = this.get_rule_by_name(rule_name, formula);

    if ( !rule ) {

        result.error = "Invalid rule name";

        return result;

    }

    var premises = rule.run();

    if ( !premises ) {

        result.error = rule.error;

        return result;

    }

    var auxiliary_premises = rule.auxiliary_premises;
    
    result.premises = [];
    
    for ( const [index, premise] of premises.entries() ) {
        
        let child_node = new Node("" + parent_node.UID + index, premise);
        
        if (!! auxiliary_premises) {

            if (!! auxiliary_premises[index]) {
                child_node.auxiliary_premises.push(auxiliary_premises[index]);
            }

        }

        this.tree.append(parent_node, child_node);

        result.premises.push(child_node);

    }

    return result;

}

Derivation.prototype.apply_rule = function(rule_name, send) {

    var leaves = this.tree.get_leaves();

    console.log(leaves);

    for ( const leaf of leaves ) {

        const leaf_element = document.getElementById(leaf.UID);

        leaf_element.classList.add("bg-danger-subtle");
        leaf_element.classList.add("text-danger-emphasis");

        leaf_element.parameters = {
            derivation : this,
            rule_name : rule_name,
            parent_node : leaf,
            send : send
        }

        leaf_element.addEventListener("click", select_leaf);

    }

    if ( leaves.length == 1 ) {

        const leaf_element = document.getElementById(leaves[0].UID);

        select_leaf.apply(leaf_element);

    }

}

function select_leaf() {

    var leaves = this.parameters.derivation.tree.get_leaves();

    for ( const leaf of leaves ) {

        const leaf_element = document.getElementById(leaf.UID);

        leaf_element.classList.remove("bg-danger-subtle");
        leaf_element.classList.remove("text-danger-emphasis");

        leaf_element.removeEventListener("click", select_leaf);

    }

    var result = this.parameters.derivation.apply_rule_aux(this.parameters.rule_name, this.parameters.parent_node);

    this.parameters.send(result);

}

/**
 * Constructor
 */
Tree = function (root) {

    this.root = root;

}

Tree.prototype.get_node_by_id = function(id) {

    if ( this.root.UID == id ) {

        return this.root;

    }

    var result_node = undefined;

    var current_node = this.root;

    for ( node of current_node.children ) {

        this.root = node;

        result_node = this.get_node_by_id(id);

    }

    this.root = current_node;

    return result_node;

}

Tree.prototype.append = function(parent_node, child_node) {

    if ( this.root.UID == parent_node.UID ) {
        
        this.root.append_child(child_node);

        return;

    }

    var current_node = this.root;

    for ( node of current_node.children ) {

        this.root = node;

        this.append(parent_node, child_node);

    }

    this.root = current_node;

}

Tree.prototype.get_leaves = function() {

    var leaves = [];

    if ( this.root.children.length == 0 ) {
        
        leaves.push(this.root);

        return leaves;

    }

    var current_node = this.root;

    for ( node of current_node.children ) {

        this.root = node;

        var other_leaves = this.get_leaves();

        leaves = leaves.concat(other_leaves);

    }

    this.root = current_node;

    return leaves;

}

/**
 * Constructor
 */
Node = function (UID, content) {

    this.UID = UID;

    this.content = this.save_content(content);

    this.auxiliary_premises = [];

    this.children = [];

}

Node.prototype.save_content = function(content) {

    return JSON.stringify(content);

}

Node.prototype.load_content = function() {

    return JSON.parse(this.content);

}

Node.prototype.append_child = function(child) {

    child.auxiliary_premises.push(this.auxiliary_premises);

    this.children.push(child);

}

