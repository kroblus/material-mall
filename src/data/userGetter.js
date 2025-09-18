import {getUserData} from "./userData";

const getUserById = (id) => {
    return getUserData().find((user) => user.userId.toString() === id.toString());
};

export {getUserById};
