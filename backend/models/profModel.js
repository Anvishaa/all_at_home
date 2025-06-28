const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const validator = require('validator')
const professionalSchema = new mongoose.Schema({
    name:{
        type: String, 
        required: true
    },
    email:{
        type: String,
        required: true,
        unique: true
    },
    phone:{
        type:String,
        required: true,
        unique:true,
    },

  profession: { type: String, required: true },
  password: { type: String, required: true },
},
{
    collection:"professionals"
});

professionalSchema.statics.login = async function (email, password) {
  const prof = await this.findOne({ email });
  if (!prof) throw Error('Incorrect email');
  const match = await bcrypt.compare(password, prof.password);
  if (!match) throw Error('Incorrect password');
  return prof;
};

//static signup method
professionalSchema.statics.signup = async function
(name, email, phone, password, profession) {

    const nameRegex= /^[A-Za-z]+(\s[A-Za-z]+){1}$/;

                // validating inputs 
                const exists = await this.findOne({ email })
                if(exists){
                    throw Error('Email already in use')
                }
            
                const phn = await this.findOne({ phone })
                if(phn){
                    throw Error('Phone number already in use')
                }
                // checking if the name is only two words
                if (!nameRegex.test(name)){
                    throw Error ('The Name must contain exactly TWO words!');
                }
                // validation
                if (!(validator.isEmail(email))){
                    throw Error('Email is not valid')
                } 
                // -----------------

const salt = await bcrypt.genSalt(10);
const hash = await bcrypt.hash(password, salt);

try{
    const user =  await this.create({ name, phone, profession, email, password: hash });
//      // debug
     console.log('New user created:')
     console.log('Email:', email)
     console.log('Generated hash:', hash)
    return user;
    }
    catch(err){
        if(err.code ===11000){
            const field = Object.keys(err.keyPattern)[0];
            throw Error(`${field} already exists`);
        }
        throw Error('there was an error creating user, please try again '+ err.message);
    }

}
module.exports = mongoose.model('Professional', professionalSchema); // This is your "professionals" collection
